/**
 * om-tour-engine.js — Orang Mesin Universal Guided Animation Tour Engine (v1.0.0)
 *
 * Kompatibel dengan Three.js r128 dan API publik OrangMesinFlow / OrangMesinFire
 * (create, start, stop, pause, resume, setRpm, setXray, setCrank, update)
 * TANPA mengubah tanda tangan API tersebut.
 */
(function (global) {
  "use strict";

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class OrangMesinTourEngine {
    constructor(options) {
      this.camera = options.camera || null;
      this.controls = options.controls || null;
      this.flowApi = options.flowApi || global.OrangMesinFlow || null;
      this.onCutaway = typeof options.onCutaway === "function" ? options.onCutaway : function () {};
      this.onHighlight = typeof options.onHighlight === "function" ? options.onHighlight : function () {};
      this.onFaultMode = typeof options.onFaultMode === "function" ? options.onFaultMode : function () {};
      this.onStepChange = typeof options.onStepChange === "function" ? options.onStepChange : function () {};
      this.baseRpm = options.baseRpm || 600;

      this.tour = null;
      this.stepIndex = -1;
      this.playing = false;
      this.elapsedInStep = 0;
      this._camStart = null;
      this._camEnd = null;
      this._camDuration = 1.0;
    }

    load(tourJson) {
      if (!tourJson || !Array.isArray(tourJson.steps) || tourJson.steps.length === 0) {
        throw new Error("Tour JSON tidak valid atau steps kosong.");
      }
      this.tour = tourJson;
      this.stepIndex = -1;
      this.playing = false;
      this.elapsedInStep = 0;
      this.goTo(0);
    }

    play() {
      if (!this.tour) return;
      this.playing = true;
      if (this.flowApi && typeof this.flowApi.resume === "function") {
        this.flowApi.resume();
      }
    }

    pause() {
      this.playing = false;
      if (this.flowApi && typeof this.flowApi.pause === "function") {
        this.flowApi.pause();
      }
    }

    next() {
      if (!this.tour) return;
      const nextIdx = (this.stepIndex + 1) % this.tour.steps.length;
      this.goTo(nextIdx);
    }

    prev() {
      if (!this.tour) return;
      const prevIdx = (this.stepIndex - 1 + this.tour.steps.length) % this.tour.steps.length;
      this.goTo(prevIdx);
    }

    goTo(index) {
      if (!this.tour || index < 0 || index >= this.tour.steps.length) return;
      const step = this.tour.steps[index];
      this.stepIndex = index;
      this.elapsedInStep = 0;

      if (this.camera && step.camera) {
        const curTarget = this.controls && this.controls.target
          ? [this.controls.target.x, this.controls.target.y, this.controls.target.z]
          : [0, 0, 0];
        this._camStart = {
          pos: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
          target: curTarget,
          fov: this.camera.fov || 45
        };
        this._camEnd = {
          pos: step.camera.position,
          target: step.camera.target,
          fov: step.camera.fov
        };
        this._camDuration = Math.max(0.1, step.camera.transition_sec || 1.0);
      }

      const vs = step.visual_state || {};
      if (this.flowApi) {
        if (typeof this.flowApi.setXray === "function") {
          this.flowApi.setXray(vs.xray_opacity || 0);
        }
        if (typeof this.flowApi.setRpm === "function") {
          this.flowApi.setRpm(this.baseRpm * (vs.rpm_scale !== undefined ? vs.rpm_scale : 1.0));
        }
      }

      this.onCutaway(vs.cutaway_plane || "none", vs.xray_opacity || 0);
      this.onHighlight(vs.highlight_components || []);
      this.onFaultMode(vs.fault_mode || null);
      this.onStepChange({
        index: this.stepIndex,
        total: this.tour.steps.length,
        step: step
      });
    }

    update(dtSeconds) {
      if (!this.tour || this.stepIndex < 0) return;
      const step = this.tour.steps[this.stepIndex];

      if (this.camera && this._camStart && this._camEnd) {
        const rawT = Math.min(1, this.elapsedInStep / this._camDuration);
        const k = easeInOutCubic(rawT);
        this.camera.position.set(
          lerp(this._camStart.pos[0], this._camEnd.pos[0], k),
          lerp(this._camStart.pos[1], this._camEnd.pos[1], k),
          lerp(this._camStart.pos[2], this._camEnd.pos[2], k)
        );
        if (this.controls && this.controls.target) {
          this.controls.target.set(
            lerp(this._camStart.target[0], this._camEnd.target[0], k),
            lerp(this._camStart.target[1], this._camEnd.target[1], k),
            lerp(this._camStart.target[2], this._camEnd.target[2], k)
          );
          if (typeof this.controls.update === "function") this.controls.update();
        }
        if (this.camera.fov !== undefined) {
          this.camera.fov = lerp(this._camStart.fov, this._camEnd.fov, k);
          if (typeof this.camera.updateProjectionMatrix === "function") {
            this.camera.updateProjectionMatrix();
          }
        }
      }

      if (this.playing) {
        this.elapsedInStep += dtSeconds;
        if (this.elapsedInStep >= step.duration_sec) {
          if (this.stepIndex + 1 < this.tour.steps.length) {
            this.goTo(this.stepIndex + 1);
          } else {
            this.pause();
          }
        }
      }
    }
  }

  global.OrangMesinTourEngine = OrangMesinTourEngine;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { OrangMesinTourEngine };
  }
})(typeof window !== "undefined" ? window : globalThis);
