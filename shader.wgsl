struct Camera {
    position: vec3f,
    rayMatrix: mat3x3f
}

struct Light {
    direction: vec3f,
    color: vec3f
}

const SUN = Light(
    vec3f(1.0, 2.0, 1.0),
    vec3f(1.0)
);

struct PointLight {
    position: vec3f,
    color: vec3f
}

const POINT_LIGHT_ONE = PointLight(
    vec3f(32, 63, 32),
    vec3f(1.0)
);

const AMBIENT = 0.15;

struct Material {
    albedo: vec3f,
    specular: f32,
    shininess: f32,
    reflectivity: f32
}

const MATERIALS = array(
    Material(vec3f(0.0), 0.0, 0.0, 0.0),
    Material(vec3f(0.2, 0.4, 0.8), 0.0, 32.0, 0.7),
    Material(vec3f(0.1, 0.1, 0.1), 0.1, 1.0, 0.1),
    Material(vec3f(0.8, 0.4, 0.2), 1, 13, 0.3),
    Material(vec3f(0.8, 0.1, 0.1), 0.5, 32, 0.7),
    Material(vec3f(0.0, 0.3, 0.0), 0, 10, 0.2)
);

struct Ray {
    o: vec3f,
    d: vec3f
}

struct Intersection {
    t_min: f32,
    t_max: f32,
    normal: vec3f
}

struct Hit {
    hit: bool,
    t: f32,
    position: vec3f,
    normal: vec3f,
    voxel: vec3i,
    material: Material
}

const MISS = Hit(false, -1.0, vec3f(0.0), vec3f(0.0), vec3i(0), MATERIALS[0]);

@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var world: texture_3d<u32>;

struct VSOut {
    @builtin(position) position: vec4f,
    @location(0) xy: vec2f,
}

@vertex fn vs(@builtin(vertex_index) i: u32) -> VSOut {
    let positions = array<vec2f, 3>(
        vec2f(-1.0, -1.0),
        vec2f( 3.0, -1.0),
        vec2f(-1.0,  3.0),
    );

    return VSOut(
        vec4f(positions[i], 0.0, 1.0),
        positions[i]
    );
}

fn min3(v: vec3f) -> f32 {
    return min(v.x, min(v.y, v.z));
}

fn max3(v: vec3f) -> f32 {
    return max(v.x, max(v.y, v.z));
}

fn safeDivide(dividend: vec3f, divisor: vec3f, inf: f32) -> vec3f {
    let zeros = divisor == vec3f(0.0);
    let safe_divisor = select(divisor, vec3f(1.0), zeros);
    return select(dividend / safe_divisor, vec3f(inf), zeros);
}

fn intersectBox(
    ray: Ray,
    b_min: vec3f,
    b_max: vec3f
) -> Intersection {
    let parallel = ray.d == vec3f(0.0);
    let outside = (ray.o < b_min) | (ray.o >= b_max);

    if (any(parallel & outside)) {
        return Intersection(1.0, -1.0, vec3f(0.0));
    }

    let safe_dir = select(ray.d, vec3f(1.0), parallel);
    let t1 = (b_min - ray.o) / safe_dir;
    let t2 = (b_max - ray.o) / safe_dir;
    let t_near = select(min(t1, t2), vec3f(-1e30), parallel);
    let t_far  = select(max(t1, t2), vec3f( 1e30), parallel);

    var axis = 0;
    if (t_near.y > t_near[axis]) { axis = 1; }
    if (t_near.z > t_near[axis]) { axis = 2; }

    var normal = vec3f(0.0);

    if (t_near[axis] >= 0.0) {
        normal[axis] = -sign(ray.d[axis]);
    }

    let t_min = max(0.0, max3(t_near));
    let t_max = min3(t_far);

    return Intersection(t_min, t_max, normal);
}

fn raycast(ray: Ray) -> Hit {
    let b_min = vec3i(0);
    let b_max = vec3i(textureDimensions(world));

    let intersection = intersectBox(ray, vec3f(b_min), vec3f(b_max));

    let t_min = intersection.t_min;
    let t_max = intersection.t_max;

    if (t_min >= t_max) { return MISS; }

    let p = ray.o + t_min * ray.d;
    let step = vec3i(sign(ray.d));

    var voxel = clamp(vec3i(select(
        floor(p),
        ceil(p) - vec3f(1.0),
        ray.d < vec3f(0.0)
    )), b_min, b_max - vec3i(1));

    let boundary = vec3f(voxel + max(step, vec3i(0)));

    let tDelta = safeDivide(vec3f(1.0), abs(ray.d), t_max);
    var tNext  = safeDivide(boundary - ray.o, ray.d, t_max);

    var t = t_min;
    var normal = intersection.normal;

    loop {
        if (any(voxel < b_min) || any(voxel >= b_max)) { break; }

        let matIdx = textureLoad(world, voxel, 0).r;

        if (matIdx != 0) {
            return Hit(
                true,
                t,
                ray.o + t * ray.d,
                normal,
                voxel,
                MATERIALS[matIdx]
            );
        }

        var axis = 0;
        if (tNext.y < tNext[axis]) { axis = 1; }
        if (tNext.z < tNext[axis]) { axis = 2; }

        t = tNext[axis];
        if (t >= t_max) { break; }

        normal = vec3f(0.0);
        normal[axis] = -f32(step[axis]);

        voxel[axis] += step[axis];
        tNext[axis] += tDelta[axis];
    }

    return MISS;
}

fn getShadow(hit: Hit, light: PointLight) -> f32 {
    let origin = hit.position + 0.001 * hit.normal;

    let direction = light.position - origin;
    let lightDistance = length(direction);

    let result = raycast(Ray(origin, direction / lightDistance));

    if (result.hit && result.t < lightDistance) {
        return 0.0;
    }

    return 1.0;
}

fn getMirror(hit: Hit, ray: Ray) -> Hit {
    let origin = hit.position + 0.001 * hit.normal;

    let direction = reflect(ray.d, hit.normal);

    return raycast(Ray(origin, direction));
}

@fragment fn fs(@location(0) xy: vec2f) -> @location(0) vec4f {
    let ray = Ray(
        camera.position,
        normalize(camera.rayMatrix * vec3f(xy, 1.0))
    );

    let result = raycast(ray);

    if (!result.hit) {
        return vec4f(0, 0, 0, 1);
    }

    let material = result.material;

    let lightDirection = normalize(POINT_LIGHT_ONE.position - result.position);

    let ambient = AMBIENT * material.albedo;
    let diffuse = POINT_LIGHT_ONE.color * material.albedo * max(
        0, dot(result.normal, lightDirection)
    );
    let specular = POINT_LIGHT_ONE.color * material.specular * pow(
        max(0, dot(
            -ray.d,
            reflect(-normalize(lightDirection), result.normal)
        )), material.shininess
    );

    let shadow = getShadow(result, POINT_LIGHT_ONE);
    let mirrorResult = getMirror(result, ray);

    let mirrorColor = mirrorResult.material.albedo;

    let r = select(0, material.reflectivity, mirrorResult.hit);

    return vec4f(
        (1 - r) * (ambient + shadow * (diffuse + specular)) +
        mirrorColor * r
        , 1);
}