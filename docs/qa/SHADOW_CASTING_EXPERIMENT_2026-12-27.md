# Shop shadow-casting experiment — 12/27/2026

Base: `dfba457343f6d124148c6681f37368a127117966` (main). Isolated clone; no production deployment or changes to another checkout. Follow-up to performance issue #7 and [Gothernet comparison PR #20](https://github.com/11anthonym/av-tech-rpg/pull/20).

## Hypothesis and bounded change

The shop batches printed surfaces into visible geometry. They inadvertently enter the dynamic shadow map even though labels are thin surface decals. The three cargo objects each have two label meshes; four camera-facing guidance planes also cast shadows. A guidance plane changes orientation with the camera and should not cast world shadows. Field-art labels already use `metadata.noShadow`.

Use that established convention for shop decals, both label sides and guidance billboards. Preserve the opt-out for a merged shop batch only if **all** source meshes have it; mixed groups must still cast shadows. Retain visible geometry, materials, shadow-receiving behavior, dynamic characters, cargo bodies, collision, camera, animations, controls, graphics presets, persistence, and domain logic. Add a read-only `shadowCasters` count to existing debug performance diagnostics (shadow-map render-list length, not a proxy for FPS).

## Measurement

Windows Server 2025 VM (4 vCPU, 16 GiB RAM), same Chrome WebGL 2 ANGLE / SwiftShader software renderer, 1280 × 720 CSS/render viewport, High preset, fresh independent browser contexts, same shop spawn. Both production portable bundles use the diagnostic count; only the candidate excludes decals and billboards. Alternating baseline/candidate in order B/C/C/B/B/C, 2-second warmup after ready, 8-second stationary requestAnimationFrame window per run. Draw counts are observed Babylon instrumentation, not measured GPU timing. Node 24.24.0 for production builds and tests. No real GPU; these short noisy samples do not qualify issue #7's hardware gate.

| Run | Variant | callbacks/s | p95 callback interval (ms) | draws | caster list | vertices | active meshes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Baseline | 4.61 | 233.4 | 104 | 58 | 31,770 | 52 |
| 2 | Candidate | 4.47 | 250.0 | 84 | 38 | 31,770 | 52 |
| 3 | Candidate | 4.60 | 250.0 | 84 | 38 | 31,770 | 52 |
| 4 | Baseline | 4.41 | 249.9 | 104 | 58 | 31,770 | 52 |
| 5 | Baseline | 4.66 | 216.7 | 104 | 58 | 31,770 | 52 |
| 6 | Candidate | 4.59 | 233.3 | 84 | 38 | 31,770 | 52 |

Median callback rate 4.61 → 4.59/s (~-0.3%, within run variation); median p95 233.4 → 250 ms. Draw calls 104 → 84 (-19.2%), shadow caster list 58 → 38 (-34.5%). Rendered geometry counts unchanged; 0 page/diagnostic errors across six runs. Median ready 2755 → 2567 ms, not sufficient evidence of improved startup. **No demonstrated FPS gain.** This is a targeted shadow correctness and workload reduction, not a frame-rate claim. Inspect real GPU behavior and representative scene appearance before accepting; do not change graphics defaults or use broader freezes that could alter collisions, animation or visibility.

Reference: [Babylon.js scene optimization documentation](https://doc.babylonjs.com/features/featuresDeepDive/scene/optimize_your_scene/). Existing field-art shadow opt-out is the primary repository precedent. Do not globally freeze active meshes or materials: dynamic cargo, portals, camera occlusion, focus and animated characters depend on changes.

## Reproduction

Build the exact base and candidate locally with Node 24 and pinned pnpm lockfile. Serve separate portable builds on loopback; start fresh browser contexts for each sample, load `/?debug=1`, wait for `#app[data-ready=true]`, warm 2s, sample rAF 8s, and inspect `window.__AV3D__.snapshot().performance`, `activeMeshes` and errors. Repeat in alternating order at identical resolution/preset from the same spawn. To compare caster counts, add the read-only count independently to baseline. For final performance qualification, use declared integrated/discrete GPU hardware and roadmap M6's longer repeatable traces per quality/area, including movement and camera orbit.

## Regression evidence

- Untouched base: 67/67 domain tests, legacy fast QA (43 unit and static), typecheck, combined Pages and portable production bundles passed.
- Candidate: 67/67 domain tests, typecheck, combined Pages and portable builds passed.
- Candidate Chromium: 10/10 passed (13.8 min), including both camera/settings cases, normal input/follow/collision/orbit/focus/reload, asset paths and legacy save preservation, damaged saves/storage denial, missing GLB/unsupported WebGL errors, shop preparation with three carry/load/reloads, complete first workday (both carts, closeout/rewards, return and consequential next shift) and second-day service evidence/return/resume. Last case took 9.2 min. Reviewed shop and carry screenshots; physical GPU and Firefox not tested. Targeted browser command: `playwright test --project=chromium foundation.spec.ts camera-settings.spec.ts shop-prep.spec.ts workday.spec.ts`. Full service repair/alternate path suite and GPU visual acceptance remain open.

## Next optimization candidate

Technician GLB has three 1024² roughness maps and eight other 1024² maps. A targeted 512² reduction of only the three roughness maps would save 12 MiB estimated RGBA8+mips (58.67 → 46.67 MiB), with no geometry, rig or animation changes. Not implemented or accepted: compare against the existing `prepare-technician.mjs` source pipeline, run glTF validation, review close-up and follow-camera portraits and materials, re-run browser interaction/character/carry cases, and verify actual GPU texture memory where feasible. Do not blanket downsample the face or normal maps. No dependencies, licenses, hosting or engine switch required.
