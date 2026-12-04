package in.jatayu.positioning;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.GnssStatus;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

/**
 * Automatic built-in device positioning and NavIC (IRNSS) capability detector
 * for JATAYU Mobile (Android).
 *
 * Uses LocationManager + GnssStatus (API 24+, CONSTELLATION_IRNSS added in API 29).
 * Never calls generic DEVICE_LOCATION a NavIC fix, and never silently substitutes
 * GPS when requireNavicOnly is enabled.
 *
 * Known Android limitations documented in docs/NAVIC_AUTO_POSITIONING_REPORT.md:
 * - CONSTELLATION_IRNSS requires Android 10 (API 29+) AND SoC RF/baseband support.
 * - Some OEM GNSS HALs do not forward IRNSS constellation metadata to GnssStatus.
 *
 * Licence: GNU GPL-3.0-or-later
 */
public class AndroidGnssNavicDetector implements LocationListener {

    /** Matches GnssStatus.CONSTELLATION_IRNSS (7) added in Android 10 (API 29). */
    public static final int CONSTELLATION_IRNSS_VALUE = 7;

    public interface Listener {
        void onPositioningStateChanged(PositioningState state);
    }

    private final Context appContext;
    private final LocationManager locationManager;
    private final Listener listener;
    private volatile boolean requireNavicOnly = false;

    private Location latestLocation = null;
    private int navicInView = 0;
    private int navicUsedInFix = 0;
    private int otherUsedInFix = 0;
    private GnssStatus.Callback gnssCallback = null;

    public AndroidGnssNavicDetector(Context context, Listener listener) {
        this.appContext = context.getApplicationContext();
        this.locationManager =
                (LocationManager) appContext.getSystemService(Context.LOCATION_SERVICE);
        this.listener = listener;
    }

    public void setRequireNavicOnly(boolean requireNavicOnly) {
        this.requireNavicOnly = requireNavicOnly;
        emitState();
    }

    public boolean hasLocationPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return true;
        }
        return appContext.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
    }

    public void start() {
        if (!hasLocationPermission()) {
            emitState();
            return;
        }
        if (locationManager == null) {
            listener.onPositioningStateChanged(
                    new PositioningState(
                            PositioningState.Mode.NAVIC_UNAVAILABLE,
                            null,
                            null,
                            null,
                            0L,
                            0,
                            0,
                            0,
                            false,
                            "Android LocationManager service is unavailable."));
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            gnssCallback =
                    new GnssStatus.Callback() {
                        @Override
                        public void onSatelliteStatusChanged(GnssStatus status) {
                            updateFromGnssStatus(status);
                        }
                    };
            locationManager.registerGnssStatusCallback(
                    gnssCallback, new Handler(Looper.getMainLooper()));
        }

        if (locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            locationManager.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER, 1500L, 1.0f, this, Looper.getMainLooper());
        } else if (locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
            locationManager.requestLocationUpdates(
                    LocationManager.NETWORK_PROVIDER, 3000L, 5.0f, this, Looper.getMainLooper());
        }
        emitState();
    }

    public void stop() {
        if (locationManager != null) {
            locationManager.removeUpdates(this);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && gnssCallback != null) {
                locationManager.unregisterGnssStatusCallback(gnssCallback);
                gnssCallback = null;
            }
        }
    }

    private void updateFromGnssStatus(GnssStatus status) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            navicInView = 0;
            navicUsedInFix = 0;
            otherUsedInFix = 0;
            emitState();
            return;
        }

        int inView = 0;
        int navicUsed = 0;
        int otherUsed = 0;
        int count = status.getSatelliteCount();
        for (int i = 0; i < count; i++) {
            int constellation = status.getConstellationType(i);
            boolean used = status.usedInFix(i);
            if (constellation == CONSTELLATION_IRNSS_VALUE) {
                inView++;
                if (used) {
                    navicUsed++;
                }
            } else if (used) {
                otherUsed++;
            }
        }

        this.navicInView = inView;
        this.navicUsedInFix = navicUsed;
        this.otherUsedInFix = otherUsed;
        emitState();
    }

    private void emitState() {
        if (!hasLocationPermission()) {
            listener.onPositioningStateChanged(
                    new PositioningState(
                            PositioningState.Mode.LOCATION_PERMISSION_REQUIRED,
                            null,
                            null,
                            null,
                            0L,
                            0,
                            0,
                            0,
                            false,
                            "Fine location permission is required."));
            return;
        }

        boolean hasFix = latestLocation != null;
        boolean irnssReportingSupported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q;
        boolean navicVerified = irnssReportingSupported && hasFix && navicUsedInFix > 0;
        boolean navicOnly = navicVerified && otherUsedInFix == 0;

        if (requireNavicOnly) {
            if (navicOnly) {
                listener.onPositioningStateChanged(
                        new PositioningState(
                                PositioningState.Mode.NAVIC_VERIFIED,
                                latestLocation.getLatitude(),
                                latestLocation.getLongitude(),
                                latestLocation.hasAccuracy() ? latestLocation.getAccuracy() : null,
                                latestLocation.getTime(),
                                navicInView,
                                navicUsedInFix,
                                0,
                                true,
                                "Position verified exclusively using NavIC (IRNSS) satellites."));
            } else {
                listener.onPositioningStateChanged(
                        new PositioningState(
                                PositioningState.Mode.NAVIC_UNAVAILABLE,
                                null,
                                null,
                                null,
                                0L,
                                navicInView,
                                navicUsedInFix,
                                otherUsedInFix,
                                false,
                                "NavIC-only mode active: device did not verify a NavIC-only fix. GPS was not substituted."));
            }
            return;
        }

        if (navicVerified) {
            listener.onPositioningStateChanged(
                    new PositioningState(
                            PositioningState.Mode.NAVIC_VERIFIED,
                            latestLocation.getLatitude(),
                            latestLocation.getLongitude(),
                            latestLocation.hasAccuracy() ? latestLocation.getAccuracy() : null,
                            latestLocation.getTime(),
                            navicInView,
                            navicUsedInFix,
                            otherUsedInFix,
                            navicOnly,
                            navicOnly
                                    ? "NavIC-only fix verified via Android GnssStatus."
                                    : "NavIC participation verified in multi-constellation fix."));
            return;
        }

        if (hasFix) {
            listener.onPositioningStateChanged(
                    new PositioningState(
                            PositioningState.Mode.DEVICE_LOCATION,
                            latestLocation.getLatitude(),
                            latestLocation.getLongitude(),
                            latestLocation.hasAccuracy() ? latestLocation.getAccuracy() : null,
                            latestLocation.getTime(),
                            navicInView,
                            navicUsedInFix,
                            otherUsedInFix,
                            false,
                            irnssReportingSupported
                                    ? "Device location active, but NavIC participation was not detected in GnssStatus."
                                    : "Device location active; Android API < 29 does not report CONSTELLATION_IRNSS."));
            return;
        }

        listener.onPositioningStateChanged(
                new PositioningState(
                        PositioningState.Mode.NAVIC_UNAVAILABLE,
                        null,
                        null,
                        null,
                        0L,
                        navicInView,
                        navicUsedInFix,
                        otherUsedInFix,
                        false,
                        "Waiting for device GNSS fix."));
    }

    @Override
    public void onLocationChanged(Location location) {
        this.latestLocation = location;
        emitState();
    }

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}

    @Override
    public void onProviderEnabled(String provider) {}

    @Override
    public void onProviderDisabled(String provider) {
        emitState();
    }
}
