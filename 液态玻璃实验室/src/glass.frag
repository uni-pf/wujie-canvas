#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;
uniform sampler2D uBackdrop;
uniform vec2 uResolution;
uniform vec2 uPointer;
#define MAX_BODIES 16
uniform vec4 uBodies[MAX_BODIES]; // center xy, half extents zw
uniform vec2 uDetails[MAX_BODIES]; // corner radius, rotation
uniform int uBodyCount;
uniform float uFusion;
uniform float uOpacity;
uniform float uRefraction;
uniform float uRange;
uniform float uThickness;
uniform float uEdge;
uniform float uFresnel;
uniform float uSpecular;
uniform float uSmoke;
uniform float uScatter;
uniform bool uOverlay;

// Rounded-rectangle distance and semicircular bevel profile adapted from
// ybouane/liquidglass, src/shaders.ts (MIT), see vendor/THIRD_PARTY.md.
float roundedRect(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + vec2(radius);
    return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - radius;
}
/* SMOOTH_MIN */
float field(vec2 p) {
    float result = 1e5;
    for (int i = 0; i < MAX_BODIES; i++) {
        if (i >= uBodyCount) break;
        vec2 local = p - uBodies[i].xy;
        float angle = uDetails[i].y;
        if (abs(angle) > 0.0001) {
            float c = cos(angle);
            float s = sin(angle);
            local = mat2(c, -s, s, c) * local;
        }
        float d = roundedRect(local, uBodies[i].zw, uDetails[i].x);
        result = (i > 0 && uFusion > 0.001) ? smin(result, d, uFusion) : min(result, d);
    }
    return result;
}
float bevelHeight(float depth, float range) {
    if (depth <= 0.0) return 0.0;
    if (depth >= range) return range;
    return sqrt(depth * (2.0 * range - depth));
}
vec2 backdropUV(vec2 pixel) {
    return clamp(pixel / uResolution, vec2(0.001), vec2(0.999));
}
vec3 backdrop(vec2 pixel) {
    return textureLod(uBackdrop, backdropUV(pixel), 0.0).rgb;
}
// Sample a prefiltered mip level so high-contrast shapes form a continuous
// soft band rather than visible copies of each sample.
vec3 diffuseBackdrop(vec2 p, float sigma, vec2 normalXY) {
    vec2 texelScale = vec2(textureSize(uBackdrop, 0)) / uResolution;
    float lod = max(0.0, log2(max(1.0, sigma * min(texelScale.x, texelScale.y) * 0.66)));
    vec2 direction = length(normalXY) > 0.03 ? normalize(normalXY) : vec2(1.0, 0.0);
    vec2 spread = direction * sigma * 0.39;
    return textureLod(uBackdrop, backdropUV(p), lod).rgb * 0.56
        + (textureLod(uBackdrop, backdropUV(p + spread), lod).rgb
           + textureLod(uBackdrop, backdropUV(p - spread), lod).rgb) * 0.22;
}
float reflectionStrip(float value, float center, float size) {
    float delta = (value - center) / size;
    return exp(-delta * delta);
}
void main() {
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uResolution;
    float distanceToEdge = field(p);
    float aa = max(0.65, fwidth(distanceToEdge) * 0.65);
    float coverage = 1.0 - smoothstep(-aa, aa, distanceToEdge);
    float shadow = 0.0;
    if (distanceToEdge > -aa && distanceToEdge < 38.0) {
        float outsideShadow = max(field(p - vec2(2.0, 7.0)), 0.0);
        shadow = 0.22 * exp(-outsideShadow * outsideShadow / 165.0);
    }
    vec3 base = backdrop(p);
    if (coverage <= 0.0) {
        outColor = uOverlay ? vec4(0.0, 0.0, 0.0, shadow) : vec4(base * (1.0 - shadow), 1.0);
        return;
    }

    float depth = max(0.0, -distanceToEdge);
    float range = max(1.0, uRange);
    float profile = bevelHeight(depth, range);
    vec2 slope = vec2(0.0);
    if (depth < range + 1.0) {
        float right = bevelHeight(-field(p + vec2(0.8, 0.0)), range);
        float left = bevelHeight(-field(p - vec2(0.8, 0.0)), range);
        float bottom = bevelHeight(-field(p + vec2(0.0, 0.8)), range);
        float top = bevelHeight(-field(p - vec2(0.0, 0.8)), range);
        slope = vec2(right - left, bottom - top) / 1.6;
    }
    vec3 normal = normalize(vec3(-slope * max(0.1, uThickness / range), 1.0));
    vec3 view = normalize(vec3((uPointer - p) / uResolution * 0.21, 1.0));
    vec3 ray = refract(-view, normal, 1.0 / 1.46);
    vec3 flatRay = refract(-view, vec3(0.0, 0.0, 1.0), 1.0 / 1.46);
    vec2 offset = (ray.xy / max(0.36, -ray.z) - flatRay.xy / max(0.36, -flatRay.z))
                  * uRefraction * (uThickness * 1.63 + profile * 0.38);
    vec2 dispersion = normal.xy * uRefraction * 1.4;
    vec2 displaced = p + offset;
    vec3 through = vec3(backdrop(displaced - dispersion).r,
                        backdrop(displaced).g,
                        backdrop(displaced + dispersion).b);
    through *= exp(-vec3(0.0016, 0.0007, 0.00024) * uThickness * (0.5 + profile / range));

    float cosAngle = clamp(dot(normal, view), 0.0, 1.0);
    float fresnel = (0.034 + 0.966 * pow(1.0 - cosAngle, 5.0)) * uFresnel;
    vec3 reflected = reflect(-view, normal);
    float softbox = reflectionStrip(reflected.y, -0.45, 0.25)
                    * (0.55 + 0.45 * reflectionStrip(reflected.x, -0.22, 0.48));
    float strip = reflectionStrip(reflected.y, 0.67, 0.10) * 0.45;
    vec3 environment = mix(backdrop(p - reflected.xy * 105.0), vec3(0.83, 0.91, 1.0),
                           clamp(softbox * 0.88 + strip, 0.0, 1.0));
    vec3 color = mix(through, environment, clamp(fresnel * 0.68, 0.0, 0.66));

    // The pointer moves the key light. The half-vector uses the live bevel normal.
    vec3 light = normalize(vec3((uPointer - p) / max(uResolution.y, 1.0) + vec2(-0.35, -0.55), 0.92));
    vec3 halfVector = normalize(light + view);
    float glint = pow(max(0.0, dot(normal, halfVector)), 54.0);
    float rim = exp(-depth / 2.1) * (0.18 + 0.82 * max(0.0, dot(normal.xy, light.xy)));
    float innerRim = exp(-pow((depth - 5.0) / 5.0, 2.0));
    float edgeLight = (rim * 0.78 + innerRim * softbox * 0.34) * uEdge;
    float spec = glint * (1.0 - smoothstep(0.0, range * 0.91, depth)) * uSpecular * 0.58;
    color *= 1.0 - innerRim * max(0.0, normal.y) * 0.17;
    color = mix(color, vec3(0.93, 0.97, 1.0), clamp(edgeLight + spec, 0.0, 0.89));

    if (uSmoke > 0.001) {
        float shoulder = exp(-pow((depth - range * 0.23) / max(2.0, range * 0.44), 2.0));
        float diffusion = max(0.2, uScatter) * (0.72 + shoulder * 0.53);
        vec3 transmitted = diffuseBackdrop(displaced, diffusion, normal.xy);
        // Neutral smoke absorbs the body of the glass. The curved edge draws
        // its color from the current texture, without a fixed red/green rim.
        float opticalDepth = 0.40 + 0.60 * profile / range;
        vec3 absorption = exp(-vec3(0.61, 0.66, 0.68) * opticalDepth
                              * (0.62 + uThickness * 0.017));
        transmitted *= absorption;
        vec2 rimRay = p + normal.xy * (range * 0.60 + uThickness * 0.40);
        vec3 rimEnvironment = diffuseBackdrop(rimRay, diffusion * 1.12, normal.xy);
        float rimBrightness = max(max(rimEnvironment.r, rimEnvironment.g), rimEnvironment.b);
        float reflectedWeight = clamp(shoulder * (0.14 + rimBrightness * 0.30) + fresnel * 0.39, 0.0, 0.68);
        vec3 smoked = mix(transmitted, rimEnvironment, reflectedWeight);
        smoked += rimEnvironment * shoulder * smoothstep(0.09, 0.78, rimBrightness) * 0.32 * uEdge;
        float softGlint = pow(max(0.0, dot(normal, halfVector)), 18.0) * shoulder * uSpecular;
        float fineRim = exp(-depth / 1.38) * (0.30 + 0.70 * max(0.0, dot(normal.xy, light.xy)));
        vec3 glintColor = mix(vec3(0.64, 0.69, 0.72), rimEnvironment, 0.68);
        smoked += glintColor * (softGlint * 0.095 + fineRim * uEdge * 0.46);
        color = mix(color, smoked, uSmoke);
    }

    float alpha = coverage * uOpacity;
    if (uOverlay) {
        float totalAlpha = alpha + shadow * (1.0 - alpha);
        outColor = vec4(color * alpha / max(totalAlpha, 0.0001), totalAlpha);
    } else {
        outColor = vec4(mix(base * (1.0 - shadow), color, alpha), 1.0);
    }
}
