export class Texture {
    constructor(
        label,
        device,
        width,
        height,
        format,
        layout
    ) {
        this.label  = label;
        this.device = device;
        this.width  = width ;
        this.height = height;
        this.format = format;
        this.layout = layout;

        this.texture = this.device.createTexture({
            label: this.label,
            size: [ this.width, this.height ],
            format: this.format,
            usage
                : GPUTextureUsage.TEXTURE_BINDING
                | GPUTextureUsage.COPY_DST
        });

        this.sampler = this.device.createSampler({
            label: this.label,
            magFilter: "nearest",
            minFilter: "nearest",
            addressModeU: "clamp-to-edge",
            addressModeV: "clamp-to-edge"
        });

        this.bindGroup = this.device.createBindGroup({
            label: this.label,
            layout: this.layout,
            entries: [
                { binding: 0, resource: this.texture },
                { binding: 1, resource: this.sampler }
            ]
        });
    }

    upload(values, bytesPerRow) {
        this.device.queue.writeTexture(
            { texture: this.texture },
            values,
            { bytesPerRow },
            { width: this.width, height: this.height }
        );
    }

    getBindGroup() {
        return this.bindGroup;
    }
}

export class Texture3D {
    constructor(
        label,
        device,
        width,
        height,
        depth,
        format = "r8uint"
    ) {
        this.label  = label;
        this.device = device;
        this.width  = width ;
        this.height = height;
        this.depth  = depth ;
        this.format = format;

        this.texture = this.device.createTexture({
            label: this.label,
            dimension: "3d",
            size: [ this.width, this.height, this.depth ],
            format: this.format,
            usage
                : GPUTextureUsage.TEXTURE_BINDING
                | GPUTextureUsage.COPY_DST
        });
    }

    upload(
        data,
        bytesPerRow  = this.width,
        rowsPerImage = this.height
    ) {
        this.device.queue.writeTexture(
            { texture: this.texture },
            data,
            { bytesPerRow, rowsPerImage },
            {
                width: this.width,
                height: this.height,
                depthOrArrayLayers: this.depth
            }
        );
    }

    resource() {
        return this.texture;
    }
}
