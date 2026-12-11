import { vec3, mat3 } from "wgpu-matrix";

export class Camera {
    constructor(
        device,
        position,
        pitch,
        yaw,
        fov = Math.PI / 3,
        aspect = 1
    ) {
        this.device = device;
        this.position = position;
        this.pitch = 0;
        this.yaw = 0;
        this.fov = fov;
        this.aspect = aspect;

        this.buffer = this.device.createBuffer({
            label: "camera",
            size: 64,
            usage
                : GPUBufferUsage.UNIFORM
                | GPUBufferUsage.COPY_DST
        });

        this.data = new Float32Array(16);

        this.rotate(pitch, yaw);

        this.update();
    }

    update() {
        const sin_pitch = Math.sin(this.pitch);
        const cos_pitch = Math.cos(this.pitch);
        const sin_yaw = Math.sin(this.yaw);
        const cos_yaw = Math.cos(this.yaw);

        this.front = vec3.create(
            cos_pitch * sin_yaw,
            sin_pitch,
            - cos_pitch * cos_yaw
        );

        this.right = vec3.normalize(
            vec3.cross(this.front, [0, 1, 0])
        );

        this.up = vec3.cross(this.right, this.front);

        this.basis = mat3.create(
            ...this.right,
            ...this.up,
            ...this.front
        );

        const h = Math.tan(this.fov / 2);
        const w = h * this.aspect;

        this.rayMatrix = mat3.create(
            ...vec3.scale(this.right, w),
            ...vec3.scale(this.up, h),
            ...this.front
        );

        this.data.set(this.position, 0);
        this.data.set(this.rayMatrix, 4);

        this.device.queue.writeBuffer(
            this.buffer, 0, this.data
        );
    }

    move(dr) {
        this.position = vec3.add(
            this.position,
            vec3.transformMat3(dr, this.basis)
        );
    }

    rotate(dPitch, dYaw) {
        this.pitch += dPitch;
        this.yaw += dYaw;

        const bound = Math.PI / 2 - 0.001;
        this.pitch = Math.max(-bound, Math.min(bound, this.pitch));

        const TAU = 2 * Math.PI

        this.yaw = this.yaw % TAU;
        if (this.yaw < 0) this.yaw += TAU;
    }

    resize(aspect) {
        this.aspect = aspect;
    }

    resource() {
        return this.buffer;
    }
}
