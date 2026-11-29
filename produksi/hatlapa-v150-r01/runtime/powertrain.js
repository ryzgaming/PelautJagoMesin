/**
 * Powertrain & Operating Lifecycle State Machine for HATLAPA V150
 * Water-Cooled 2-Stage 2-Cylinder 90° V Marine Starting Air Compressor (30 bar, 1500 rpm nominal).
 *
 * Lifecycle phases:
 *   off -> engaging (contactor pull-in & solenoid unloader open)
 *       -> cranking (unloaded start & condensate purge blowdown, 0 -> 1150 rpm)
 *       -> firing   (solenoid unloader closes, loading transition 1150 -> 1450 rpm, stage pressures build)
 *       -> running  (steady 2-stage compression at 1500 rpm: LP = 4.5 bar, HP = 30.0 bar)
 *       -> stopping (motor power cut, unloader blowdown opens, stage pressures decay to 0 bar)
 *       -> off
 */

export const idleRPM = 1500;
export const maxRatedRPM = 1800;

export const POWERTRAIN_CONFIG = Object.freeze({
  machineId: "hatlapa-v150-r01",
  machineName: "HATLAPA V150",
  machineType: "two_stage_v90_starting_air_compressor",
  combustorPresent: false,
  cylinders: 2,
  stages: 2,
  vAngleDeg: 90,
  crankThrows: 1,
  stage1BoreMm: 180,
  stage2BoreMm: 75,
  strokeMm: 100,
  idleRpm: idleRPM,
  nominalRpm: idleRPM,
  maxRpm: maxRatedRPM,
  nominalLpBar: 4.5,
  nominalHpBar: 30.0
});

export function createPowertrainState() {
  return {
    running: false,
    enginePhase: "off",
    phaseTime: 0,
    rpm: 0,
    simTime: 0,
    angle: 0,
    starterEngagement: 0,
    lpPressureBar: 0,
    hpPressureBar: 0,
    unloaderOpen: true,
    driveAngles: { starting: 0, running: 0, both: 0 }
  };
}

export function createPowertrain({
  state = createPowertrainState(),
  mechanics = null,
  changed = () => {}
} = {}) {
  const visualCyclesPerSecond = 0.72;
  const engageDuration = 0.42;
  const crankDuration = 1.25;
  const fireDuration = 0.88;
  const stopDuration = 1.18;
  const crankingRPM = 820;

  function syncMechanics(dt = 0) {
    mechanics?.tick?.({
      phase: state.enginePhase,
      phaseTime: state.phaseTime,
      dt,
      rpm: state.rpm,
      crankRadians: state.driveAngles.both,
      starterRadians: state.driveAngles.starting,
      engagement: state.starterEngagement
    });
  }

  function reset() {
    state.running = false;
    state.enginePhase = "off";
    state.phaseTime = 0;
    state.rpm = 0;
    state.simTime = 0;
    state.angle = 0;
    state.starterEngagement = 0;
    state.lpPressureBar = 0;
    state.hpPressureBar = 0;
    state.unloaderOpen = true;
    state.driveAngles.starting = 0;
    state.driveAngles.running = 0;
    state.driveAngles.both = 0;
    mechanics?.reset?.();
  }

  function start() {
    if (state.running) return false;
    state.running = true;
    if (state.enginePhase === "off" || state.enginePhase === "stopping") {
      state.enginePhase = "engaging";
      state.phaseTime = 0;
      state.rpm = 0;
      state.starterEngagement = 0;
      state.unloaderOpen = true;
      syncMechanics(0);
    }
    changed();
    return true;
  }

  function pause() {
    if (!state.running) return false;
    state.running = false;
    changed();
    return true;
  }

  function stop() {
    if (state.enginePhase === "off" && !state.running) return false;
    state.running = true;
    state.enginePhase = "stopping";
    state.phaseTime = 0;
    state.unloaderOpen = true;
    syncMechanics(0);
    changed();
    return true;
  }

  function step(delta, stage = null) {
    const dt = Math.max(0, Math.min(0.25, Number(delta) || 0));
    if (!state.running || dt <= 0) return state;

    state.phaseTime += dt;
    let phaseChanged = false;

    if (state.enginePhase === "engaging") {
      const progress = Math.min(1, state.phaseTime / engageDuration);
      state.starterEngagement = progress;
      state.unloaderOpen = true;
      state.rpm = Math.round(180 * progress);
      state.lpPressureBar = Number((0.15 * progress).toFixed(2));
      state.hpPressureBar = Number((0.25 * progress).toFixed(2));
      if (state.phaseTime >= engageDuration) {
        state.enginePhase = "cranking";
        state.phaseTime = 0;
        state.starterEngagement = 1;
        phaseChanged = true;
      }
    } else if (state.enginePhase === "cranking") {
      const ramp = Math.min(1, state.phaseTime / 0.45);
      state.starterEngagement = 1;
      state.unloaderOpen = true;
      state.rpm = Math.round(180 + (crankingRPM - 180) * (ramp * ramp * (3 - 2 * ramp)));
      state.lpPressureBar = Number((0.25 + 0.35 * ramp).toFixed(2));
      state.hpPressureBar = Number((0.40 + 0.60 * ramp).toFixed(2));
      if (state.phaseTime >= crankDuration) {
        state.enginePhase = "firing";
        state.phaseTime = 0;
        state.unloaderOpen = false;
        phaseChanged = true;
      }
    } else if (state.enginePhase === "firing") {
      const progress = Math.min(1, state.phaseTime / fireDuration);
      const smooth = progress * progress * (3 - 2 * progress);
      state.unloaderOpen = false;
      state.rpm = Math.round(crankingRPM + (idleRPM - crankingRPM) * smooth);
      state.starterEngagement = Math.max(0, 1 - progress * 1.6);
      state.lpPressureBar = Number((0.60 + (4.5 - 0.60) * smooth).toFixed(2));
      state.hpPressureBar = Number((1.0 + (30.0 - 1.0) * smooth).toFixed(1));
      if (state.phaseTime >= fireDuration) {
        state.enginePhase = "running";
        state.phaseTime = 0;
        state.rpm = idleRPM;
        state.starterEngagement = 0;
        state.lpPressureBar = 4.5;
        state.hpPressureBar = 30.0;
        phaseChanged = true;
      }
    } else if (state.enginePhase === "running") {
      state.rpm = idleRPM;
      state.starterEngagement = 0;
      state.unloaderOpen = false;
      state.lpPressureBar = Number((4.5 + 0.08 * Math.sin(state.angle - Math.PI / 4)).toFixed(2));
      state.hpPressureBar = Number((30.0 + 0.30 * Math.sin(state.angle + Math.PI / 4)).toFixed(1));
    } else if (state.enginePhase === "stopping") {
      const progress = Math.min(1, state.phaseTime / stopDuration);
      state.starterEngagement = Math.min(1, progress * 1.4);
      state.unloaderOpen = true;
      state.rpm = Math.round(idleRPM * (1 - progress) * (1 - progress));
      state.lpPressureBar = Number((4.5 * Math.pow(1 - progress, 2.2)).toFixed(2));
      state.hpPressureBar = Number((30.0 * Math.pow(1 - progress, 2.2)).toFixed(1));
      if (progress >= 1) {
        state.running = false;
        state.enginePhase = "off";
        state.phaseTime = 0;
        state.rpm = 0;
        state.starterEngagement = 0;
        state.lpPressureBar = 0;
        state.hpPressureBar = 0;
        state.unloaderOpen = true;
        syncMechanics(dt);
        changed();
        return state;
      }
    }

    const speedFactor = stage?.speed || 1;
    const rate = state.rpm / idleRPM;
    const cycleDelta = dt * speedFactor * rate;
    const angleDelta = cycleDelta * visualCyclesPerSecond * Math.PI * 2;
    state.simTime += cycleDelta;
    state.angle = (state.angle + angleDelta) % (Math.PI * 4);
    state.driveAngles.both = (state.driveAngles.both + angleDelta) % (Math.PI * 40);
    if (["engaging", "cranking", "stopping"].includes(state.enginePhase)) {
      state.driveAngles.starting = (state.driveAngles.starting + angleDelta) % (Math.PI * 40);
    }
    if (["firing", "running", "stopping"].includes(state.enginePhase)) {
      state.driveAngles.running = (state.driveAngles.running + angleDelta) % (Math.PI * 40);
    }
    syncMechanics(dt * speedFactor);
    if (phaseChanged) changed();
    return state;
  }

  function snapshot() {
    return {
      phase: state.enginePhase,
      running: state.running,
      paused: !state.running && state.enginePhase !== "off",
      rpm: state.rpm,
      crankAngleRad: state.angle,
      lpPressureBar: state.lpPressureBar,
      hpPressureBar: state.hpPressureBar,
      unloaderOpen: state.unloaderOpen
    };
  }

  return Object.freeze({
    config: POWERTRAIN_CONFIG,
    state,
    reset,
    start,
    pause,
    resume: start,
    stop,
    step,
    snapshot
  });
}

if (typeof globalThis !== "undefined") {
  globalThis.OrangMesinPowertrain = {
    idleRPM,
    POWERTRAIN_CONFIG,
    createPowertrainState,
    createPowertrain
  };
}
