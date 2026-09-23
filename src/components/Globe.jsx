import React, { useEffect, useRef, useCallback } from "react";
import { geoOrthographic, geoPath, geoGraticule10, geoContains, geoCentroid } from "d3-geo";
import { select } from "d3-selection";
import { drag } from "d3-drag";
import { timer } from "d3-timer";
import versor from "versor";

// A draggable, auto-rotating globe rendered to canvas.
// Props:
//   features      : array of GeoJSON country features (each with .id)
//   records       : { [numericId]: {color, ...} } — learned countries
//   selectedId    : currently selected country id (highlighted)
//   spinning      : boolean, auto-rotate when not dragging
//   onSelect(id)  : called with a country id when clicked (or null for ocean)
export default function Globe({ features, records, selectedId, spinning, focusId, focusNonce, onSelect }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ rotate: [0, -15, 0] });

  // Keep latest props available to the render loop without re-binding.
  const propsRef = useRef({ features, records, selectedId, spinning });
  propsRef.current = { features, records, selectedId, spinning };

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const radius = Math.min(w, h) / 2 - 8;
    const projection = geoOrthographic()
      .rotate(stateRef.current.rotate)
      .translate([w / 2, h / 2])
      .scale(radius)
      .clipAngle(90);
    stateRef.current.projection = projection;
    const path = geoPath(projection, ctx);

    // Ocean sphere
    ctx.beginPath();
    path({ type: "Sphere" });
    ctx.fillStyle = "#dfeaf2";
    ctx.fill();

    // Graticule
    ctx.beginPath();
    path(geoGraticule10());
    ctx.strokeStyle = "rgba(120,140,160,0.35)";
    ctx.lineWidth = 0.5;
    ctx.stroke();

    const { features: feats, records: recs, selectedId: sel } = propsRef.current;

    // Countries. Finished = filled with its duration colour; in-progress
    // (has a record but no finishDate) = faint fill + dashed outline; blank otherwise.
    for (const f of feats) {
      const rec = recs[f.id];
      const inProgress = rec && !rec.finishDate;
      ctx.beginPath();
      path(f);
      ctx.fillStyle = rec ? (inProgress ? "#fdf3d8" : rec.color) : "#f6f4ef";
      ctx.fill();
      if (inProgress) {
        ctx.setLineDash([3, 2]);
        ctx.strokeStyle = "#c98a00";
        ctx.lineWidth = 1;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle = "#8b9aa8";
        ctx.lineWidth = 0.4;
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Selected outline on top
    if (sel != null) {
      const f = feats.find((x) => x.id === sel);
      if (f) {
        ctx.beginPath();
        path(f);
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Sphere rim
    ctx.beginPath();
    path({ type: "Sphere" });
    ctx.strokeStyle = "rgba(60,80,100,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }, []);

  // Auto-rotation timer. The spin is always about the true geographic pole
  // (longitude only). If you've dragged the globe to an odd tilt/roll, the
  // polar axis eases back upright to its default while the spin continues
  // independently — so play never spins around an arbitrarily-tilted axis.
  useEffect(() => {
    const DEFAULT_TILT = -15; // rotate[1]
    const DEFAULT_ROLL = 0;   // rotate[2]
    let last = 0;
    const t = timer((elapsed) => {
      if (propsRef.current.spinning && !stateRef.current.dragging) {
        const dt = elapsed - last;
        const r = stateRef.current.rotate;
        r[0] = (r[0] + dt * 0.006) % 360; // spin about the pole
        const ease = Math.min(1, dt * 0.0025); // right the axis over ~1s
        r[1] += (DEFAULT_TILT - r[1]) * ease;
        r[2] += (DEFAULT_ROLL - r[2]) * ease;
      }
      last = elapsed;
      render();
    });
    return () => t.stop();
  }, [render]);

  // Animate the globe so a picked country rotates into view (list/search picks).
  useEffect(() => {
    if (!focusNonce || focusId == null) return;
    const f = propsRef.current.features.find((x) => x.id === focusId);
    if (!f) return;
    const [lon, lat] = geoCentroid(f);
    const start = stateRef.current.rotate.slice();
    const target = [-lon, -lat, 0];
    // shortest angular path for longitude
    let dl = ((target[0] - start[0] + 540) % 360) - 180;
    const dp = target[1] - start[1];
    const dg = target[2] - start[2];
    const dur = 700;
    let t0 = null;
    stateRef.current.focusing = true;
    const anim = timer((elapsed) => {
      if (t0 == null) t0 = elapsed;
      const k = Math.min(1, (elapsed - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // easeInOutQuad
      stateRef.current.rotate = [start[0] + dl * e, start[1] + dp * e, start[2] + dg * e];
      render();
      if (k >= 1) { anim.stop(); stateRef.current.focusing = false; }
    });
    return () => { anim.stop(); stateRef.current.focusing = false; };
  }, [focusNonce, focusId, render]);

  // Drag-to-rotate using versor for natural trackball feel.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let v0, q0, r0, dragged;

    const dragBehavior = drag()
      .on("start", (event) => {
        stateRef.current.dragging = true;
        dragged = false;
        const proj = stateRef.current.projection;
        v0 = versor.cartesian(proj.invert([event.x, event.y]));
        q0 = versor(r0 = proj.rotate());
      })
      .on("drag", (event) => {
        dragged = true;
        const proj = stateRef.current.projection;
        const v1 = versor.cartesian(proj.rotate(r0).invert([event.x, event.y]));
        const q1 = versor.multiply(q0, versor.delta(v0, v1));
        stateRef.current.rotate = versor.rotation(q1);
        render();
      })
      .on("end", (event) => {
        stateRef.current.dragging = false;
        if (!dragged) handleClick(event.x, event.y);
      });

    function handleClick(x, y) {
      const proj = stateRef.current.projection;
      const ll = proj.invert([x, y]);
      if (!ll) return;
      const { features: feats } = propsRef.current;
      // geoContains works on lon/lat; find the front-hemisphere hit.
      let hit = null;
      for (const f of feats) {
        if (geoContainsFeature(f, ll)) {
          hit = f.id;
          break;
        }
      }
      onSelect(hit);
    }

    select(canvas).call(dragBehavior);
    return () => select(canvas).on(".drag", null);
  }, [render, onSelect]);

  return <canvas ref={canvasRef} className="globe-canvas" />;
}

function geoContainsFeature(feature, point) {
  return geoContains(feature, point);
}
