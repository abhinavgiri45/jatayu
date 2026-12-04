package in.jatayu.positioning;

/**
 * Shared JATAYU automatic device positioning states across Android, PC, and Web.
 * Licence: GNU GPL-3.0-or-later
 */
public final class PositioningState {

    public enum Mode {
        NAVIC_VERIFIED,
        DEVICE_LOCATION,
        NAVIC_UNAVAILABLE,
        LOCATION_PERMISSION_REQUIRED
    }

    public final Mode mode;
    public final Double latitude;
    public final Double longitude;
    public final Float accuracyMeters;
    public final long timestampMillis;
    public final int navicSatellitesInView;
    public final int navicSatellitesUsedInFix;
    public final int otherConstellationsUsedInFix;
    public final boolean navicOnlyVerified;
    public final String reason;

    public PositioningState(
            Mode mode,
            Double latitude,
            Double longitude,
            Float accuracyMeters,
            long timestampMillis,
            int navicSatellitesInView,
            int navicSatellitesUsedInFix,
            int otherConstellationsUsedInFix,
            boolean navicOnlyVerified,
            String reason) {
        this.mode = mode;
        this.latitude = latitude;
        this.longitude = longitude;
        this.accuracyMeters = accuracyMeters;
        this.timestampMillis = timestampMillis;
        this.navicSatellitesInView = navicSatellitesInView;
        this.navicSatellitesUsedInFix = navicSatellitesUsedInFix;
        this.otherConstellationsUsedInFix = otherConstellationsUsedInFix;
        this.navicOnlyVerified = navicOnlyVerified;
        this.reason = reason;
    }
}
