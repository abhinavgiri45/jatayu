import { useMemo, useState } from 'react';
import {
  INDIA_SIMULATION_ANCHORS,
  ModularPositioningEngine,
  SimulatedNavicProvider,
  createLocationDataModel,
  createSimulatedNavicInput,
  type LocationDataModel,
  type PositioningEngineOutput,
  type SimulatedAnchor
} from '@jatayu/shared';

export function useSimulator() {
  const [anchorId, setAnchorId] = useState<string>(INDIA_SIMULATION_ANCHORS[0].id);
  const [tick, setTick] = useState<number>(0);

  const engine = useMemo(() => new ModularPositioningEngine([new SimulatedNavicProvider()]), []);

  const activeAnchor: SimulatedAnchor = useMemo(
    () => INDIA_SIMULATION_ANCHORS.find((a) => a.id === anchorId) ?? INDIA_SIMULATION_ANCHORS[0],
    [anchorId]
  );

  const output: PositioningEngineOutput = useMemo(() => {
    const input = createSimulatedNavicInput(activeAnchor, tick);
    return engine.evaluate(input);
  }, [engine, activeAnchor, tick]);

  const locationModel: LocationDataModel = useMemo(
    () => createLocationDataModel(activeAnchor, output),
    [activeAnchor, output]
  );

  const stepSimulation = () => setTick((t) => t + 1);

  return {
    anchors: INDIA_SIMULATION_ANCHORS,
    activeAnchor,
    setAnchorId,
    tick,
    stepSimulation,
    output,
    locationModel
  };
}
