import { Renderer } from './renderer.js';
import { vec3 } from 'wgpu-matrix';
import { Camera } from './camera.js';
import { Controller } from './controller.js';

function displayError(msg) {
    console.error(msg);
    alert(msg);
}

async function init(canvas) {
    if (!navigator.gpu) throw new Error("WebGPU is not supported");

    const adapter = await navigator.gpu.requestAdapter({
        powerPreference: "high-performance"
    });
    if (!adapter) throw new Error("No suitable GPU adapter found");

    const context = canvas.getContext("webgpu");
    if (!context) throw new Error("Failed to create WebGPU context");

    const device = await adapter.requestDevice();

    device.addEventListener("uncapturederror", e =>
        displayError(`WebGPU error: ${e.error.message}`)
    );

    device.lost.then(info => {
        if (info.reason === "destroyed") return;
        displayError(`GPU device lost: ${info.message}`);
    });

    const format = navigator.gpu.getPreferredCanvasFormat();

    context.configure({ device, format });

    return { context, device, format };
}

async function *frames() {
    let previous = await new Promise(requestAnimationFrame);
    for (;;) {
        const timestamp = await new Promise(requestAnimationFrame);
        yield [timestamp - previous, timestamp];
        previous = timestamp;
    }
}

async function main() {
    const canvas = document.getElementById("voxel-canvas");
    const { context, device, format } = await init(canvas);

    const position = vec3.create(100, 80, 100);

    const camera = new Camera(
        device,
        position,
        -0.463,
        -Math.PI / 4
    );

    function resize() {
        const dpr = window.devicePixelRatio ?? 1;

        const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const height = Math.max(1, Math.round(canvas.clientHeight * dpr));

        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;

            camera.resize(canvas.width / canvas.height);
        }
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // render

    const controller = new Controller(canvas, camera);

    const renderer = new Renderer(
        device,
        context,
        format,
        './shader.wgsl',
        camera,
        64, 64, 64
    );

    await renderer.init();

    for await (const [dt] of frames()) {
        controller.update();
        camera.update();
        renderer.render();
    }
}



main().catch(error => displayError(`Application Failed: ${error}`));