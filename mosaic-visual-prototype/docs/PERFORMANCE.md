# Performance report — 2026-12-02

Machine reported Apple M4 and 24 GiB memory. Browser testing used the Codex in-app Chromium browser, reporting Chrome/158.0.0.0. The project was served by local Vite on 127.0.0.1. The runtime reported WebGL2 float render-target support and enabled GPUComputationRenderer. No Ollama or backend was started by this test.

The final sustained 60-second browser run at 1280×800 CSS pixels, DPR 1, and 100,000 particles captured 3,601 frames across repeated scatter/rebuild cycles. It averaged 60.0 FPS; median frame time was 16.7 ms, 95th percentile 17.3 ms, maximum 17.7 ms, and zero frames exceeded 33.34 ms. This measures animation frame intervals, not GPU execution time or acoustic/physical behavior. Raw data: [benchmark-desktop-final.json](benchmark-desktop-final.json).

An earlier 60-second run at the same viewport, DPR 1.75, and count also averaged 60.0 FPS with a 16.7 ms median, 17.6 ms 95th percentile, 17.8 ms maximum and zero slow frames. Raw data: [benchmark-desktop.json](benchmark-desktop.json). These are two browser observations, not a controlled comparison of DPR because render state and background workload differed.

The final run reported 33.3 MiB JavaScript heap, three geometries, seven textures and roughly 10.7 MiB for seven 317×317 RGBA32F simulation images. The heap API is browser-specific and excludes most GPU/unified memory. The texture calculation excludes geometry, framebuffer overhead and driver allocations. Browser resource counts matched after three destroy/remount cycles, with one canvas present; this does not prove there is no driver leak.

A narrow 470×979 viewport was visually checked. The component raised the camera distance to keep shoulders visible. Physical touch, Safari, battery impact, thermal soak and concurrent local AI inference remain unmeasured. Synthetic touch routing passed automated tests. GPU readback demonstrated finite positions and return error below 0.000003 scene units after three scatter/rebuild cycles; [full readback](gpu-verification.json). The fallback can be forced with `?fallback&dev`, but its frame rate was not benchmarked here.

For reproducible browser measurements, open `?dev`, expand **Performance & verification**, choose a quality level, then select **Run 60-second benchmark**. Use **Export metrics** for the JSON. **Verify GPU reconstruction** performs a deliberate GPU readback and pauses the sculpture. **Destroy & remount** checks the lifecycle. These operations can briefly stall the browser and should not run during ordinary cinematic use.
