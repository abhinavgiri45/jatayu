import type {
  GnssReceiverInput,
  PositioningEngineOutput,
  PositioningProvider,
  SatelliteSystem
} from './types.js';
import { validateReceiverInput } from './validation.js';
import { SimulatedNavicProvider } from './simulator.js';

/**
 * Modular Positioning Engine for JATAYU.
 *
 * Accepts pluggable providers so future NavIC / Multi-GNSS serial or WebSocket
 * hardware bridges can replace the M1 simulator without changing map or API layers.
 */
export class ModularPositioningEngine {
  private readonly providers = new Map<string, PositioningProvider>();
  private activeProviderId: string;

  constructor(initialProviders?: PositioningProvider[]) {
    const defaults = initialProviders && initialProviders.length > 0
      ? initialProviders
      : [new SimulatedNavicProvider()];

    for (const provider of defaults) {
      this.providers.set(provider.id, provider);
    }
    this.activeProviderId = defaults[0].id;
  }

  public registerProvider(provider: PositioningProvider): void {
    this.providers.set(provider.id, provider);
  }

  public setActiveProvider(providerId: string): void {
    if (!this.providers.has(providerId)) {
      throw new Error(`Positioning provider "${providerId}" is not registered.`);
    }
    this.activeProviderId = providerId;
  }

  public listProviders(): ReadonlyArray<{
    id: string;
    name: string;
    isSimulated: boolean;
    supportedSystems: ReadonlyArray<SatelliteSystem>;
  }> {
    return Array.from(this.providers.values()).map((p) => ({
      id: p.id,
      name: p.name,
      isSimulated: p.isSimulated,
      supportedSystems: p.supportedSystems
    }));
  }

  public evaluate(input?: GnssReceiverInput): PositioningEngineOutput {
    const provider = this.providers.get(this.activeProviderId);
    if (!provider) {
      return {
        engineVersion: '0.1.0',
        providerId: this.activeProviderId,
        status: 'AWAITING_RECEIVER_HARDWARE',
        observation: null,
        satellites: [],
        warnings: ['No active positioning provider configured.']
      };
    }

    if (input) {
      const check = validateReceiverInput(input);
      if (!check.valid) {
        return {
          engineVersion: '0.1.0',
          providerId: provider.id,
          status: 'INVALID_INPUT',
          observation: null,
          satellites: [],
          warnings: check.errors
        };
      }
    }

    return provider.computePosition(input);
  }
}
