import { Texture3D } from './texture.js';

export class Renderer {
    constructor(
        device, context, targetFormat, shaderPath,
        camera, width, height, depth
    ) {
        this.device = device;
        this.context = context;
        this.targetFormat = targetFormat;
        this.shaderPath = shaderPath;
        this.camera = camera;

        this.world = new Texture3D(
            "voxel grid",
            device,
            width, height, depth
        );
    }

    async loadShaders() {
        const response = await fetch(this.shaderPath);

        if (!response.ok) throw new Error(`
            Failed to load shader: ${this.shaderPath} (${response.status})
        `);

        this.module = this.device.createShaderModule({
            code: await response.text()
        });

        const info = await this.module.getCompilationInfo();

        for (const msg of info.messages) {
            const text = `
                ${this.shaderPath}:${msg.lineNum}:${msg.linePos}: ${msg.message}
            `;

            switch (msg.type) {
                case "error": console.error(text); break;
                case "warning": console.warn(text); break;
                case "info": console.info(text); break;
            }
        }

        if (info.messages.some(msg => msg.type === "error"))
            throw new Error(`Shader compilation failed: ${this.shaderPath}`);
    }

    async createPipeline() {
        this.pipeline = await this.device.createRenderPipelineAsync({
            label: "render pipeline",
            layout: "auto",
            vertex: {
                module: this.module,
                entryPoint: "vs"
            },
            fragment: {
                module: this.module,
                entryPoint: "fs",
                targets: [{ format: this.targetFormat }]
            }
        });
    }

    createWorld() {
        const { width, height, depth } = this.world;
        const data = new Uint8Array(width * height * depth);

        for (let z = 0; z < depth; z++)
            for (let y = 0; y < height; y++)
                for (let x = 0; x < width; x++) {
                    const i = x + width * (y + height * z);

                    const dx = x + 0.5 - 16;
                    const dy = y + 0.5 - 16;
                    const dz = z + 0.5 - depth / 2;

                    if (dx * dx + dy * dy + dz * dz <= 144)
                        data[i] = 1;

                    else data[i] = 0;
                }

        for (let z = 0; z < height; z++)
            for (let x = 0; x < width; x++) {
                const y = 0;
                const i = x + width * (y + height * z);
                data[i] = 6;
            }

        for (let y = 0; y < height; y++)
            for (let x = 0; x < width; x++) {
                const z = 0;
                const i = x + width * (y + height * z);
                data[i] = 5;
            }

        for (let z = 0; z < height; z++)
            for (let y = 0; y < width; y++) {
                const x = 0;
                const i = x + width * (y + height * z);
                data[i] = 2;
            }

        for (let z = 10; z <= 20; z++)
            for (let y = 0; y <= 20; y++)
                for (let x = 40; x <= 45; x++) {
                    const i = x + width * (y + height * z);
                    data[i] = 3;
                }

        for (let z = 42; z <= 60; z++)
            for (let y = 0; y <= 18; y++)
                for (let x = 42; x <= 60; x++) {
                    const i = x + width * (y + height * z);
                    const dx = x + 0.5 - 51;
                    const dy = y + 0.5 - 9;
                    const dz = z + 0.5 - 51;
                    if (dx * dx + dy * dy + dz * dz <= 81)
                        data[i] = 4;
                }
                    

        this.world.upload(data);
    }

    createBindGroups() {
        this.bindGroup = this.device.createBindGroup({
            label: "bind group",
            layout: this.pipeline.getBindGroupLayout(0),
            entries: [
                {
                    binding: 0,
                    resource: { buffer: this.camera.resource() }
                },
                {
                    binding: 1,
                    resource: this.world.resource().createView()
                }
            ]
        });
    }

    async init() {
        await this.loadShaders();
        await this.createPipeline();
        this.createBindGroups();
        this.createWorld();
    }

    render() {
        const encoder = this.device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
            colorAttachments: [{
                view: this.context.getCurrentTexture().createView(),
                clearValue: [0, 0, 0, 1],
                loadOp: 'clear',
                storeOp: 'store'
            }]
        });
        pass.setPipeline(this.pipeline);
        pass.setBindGroup(0, this.bindGroup);
        pass.draw(3);
        pass.end();
        this.device.queue.submit([ encoder.finish() ]);
    }
}