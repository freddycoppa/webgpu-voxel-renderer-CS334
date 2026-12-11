import { vec3 } from 'wgpu-matrix';

export class Controller {
    constructor(canvas, camera, sensitivity = 0.002) {
        this.canvas = canvas;
        this.camera = camera;
        this.sensitivity = sensitivity;

        this.keys = new Set();

        window.addEventListener(
            "keydown",
            e => this.keys.add(e.code)
        );
        window.addEventListener(
            "keyup",
            e => this.keys.delete(e.code)
        );
        window.addEventListener(
            "blur",
            () => this.keys.clear()
        );

        this.canvas.addEventListener(
            "click",
            () => this.canvas.requestPointerLock()
        );

        this.canvas.addEventListener(
            "mousemove", e => {
                if (document.pointerLockElement !== this.canvas)
                    return;
                this.camera.rotate(
                    -e.movementY * this.sensitivity,
                     e.movementX * this.sensitivity
                );
            }
        );
    }

    update(speed = 0.5) {
        if (this.keys.has("KeyW"))
            this.camera.move(vec3.scale([0, 0, 1], speed));
        if (this.keys.has("KeyS"))
            this.camera.move(vec3.scale([0, 0, -1], speed));
        if (this.keys.has("KeyA"))
            this.camera.move(vec3.scale([-1, 0, 0], speed));
        if (this.keys.has("KeyD"))
            this.camera.move(vec3.scale([1, 0, 0], speed));
        if (this.keys.has("KeyQ"))
            this.camera.move(vec3.scale([0, 1, 0], speed));
        if (this.keys.has("KeyE"))
            this.camera.move(vec3.scale([0, -1, 0], speed));
    }
}
