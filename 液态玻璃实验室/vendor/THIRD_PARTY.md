# 第三方源码与许可证

版本、npm tarball、完整性摘要与可取得的提交号在 [sources.json](sources.json)。四个 npm 包的下载内容均按 `dist.integrity` 校验。

| 来源 | 固定版本与许可 | 本地保留与用途 |
| --- | --- | --- |
| [Three.js](https://github.com/mrdoob/three.js/tree/7e89746a687bb88271253698fa108b1dd59825d0) | 0.187.0 · MIT | [three/](three/) 保留浏览器运行模块、RoundedBoxGeometry、RoomEnvironment、材质及透射 shader 源文件和原始 LICENSE。透射基准直接运行 MeshPhysicalMaterial。 |
| [ybouane/liquidglass](https://github.com/ybouane/liquidglass/blob/2c8ff3de131fbd29e34ce389979f8d025a61c1a9/src/shaders.ts) | 1.0.3 · MIT | [liquidglass/](liquidglass/) 保留该提交的原始 shader 与包 README 中的许可声明。上游包未附单独 LICENSE 文件。本项目复用其中的圆角矩形距离与半圆倒角高度计算，注明来源。 |
| [glsl-smooth-min](https://github.com/glslify/glsl-smooth-min/tree/8d3de0da55e375b2d907cfe33caf79a11fa7258e) | 1.0.0 · MIT | [smooth-min/](smooth-min/) 保留 GLSL 源文件及上游 LICENSE.md。编译时载入 `poly.glsl`，去除打包器指令。 |
| [Rebound JS](https://github.com/facebookarchive/rebound-js) | 0.1.0 · BSD-3-Clause | [rebound/](rebound/) 保留浏览器版、原始 LICENSE 和 PATENTS。运动系统用 SteppingSimulationLooper 驱动弹簧。 |

MIT 与 BSD-3-Clause 允许商业使用，分发复用源码时应按各自许可保留原声明。Rebound 的附加专利条款见其原始 PATENTS。

## 源码筛选

| 候选 | 阅读的源码及技术 | 复用判断、局限与许可证 |
| --- | --- | --- |
| Three.js | `src/materials/MeshPhysicalMaterial.js`、`transmission_pars_fragment.glsl.js`。透射缓冲、IOR、厚度、色散、环境贴图。 | MIT。原生 ES 模块直接安装并运行，适合独立 3D 透射基准。离散网格要做融合，另需连续曲面重建。 |
| [Drei / Drei Vanilla](https://github.com/pmndrs/drei/blob/master/src/core/MeshTransmissionMaterial.tsx) | `MeshTransmissionMaterial.tsx`、Vanilla 对应的 `MeshTransmissionMaterial.ts`。FBO 捕获背景，通过 `onBeforeCompile` 改写 Three.js 透射，采样色散和粗糙度。 | MIT。Drei 需要 React 和 R3F，Vanilla 可用于 Three.js。动态多物体需要管理额外采样和帧缓冲，与当前 2D 单距离场方案重叠。 |
| [React Three Fiber](https://github.com/pmndrs/react-three-fiber/tree/e6ec3506ebf7879c26bd5ac27986b5d4421f3254) | React 渲染器与 Three.js 实例绑定。材质仍由 Three.js 或 Drei 提供。 | MIT。可安装 React 项目，当前两个工程都是浏览器 ES 模块，添加该桥接层不会改善折射。 |
| ybouane/liquidglass | `src/shaders.ts` 的 `FS_GLASS`。背景采样、倒角法线、色散、菲涅尔、镜面高光。 | MIT。算法可直接移植，复用其倒角和距离函数。完整库以 DOM 栅格化为主，连续融合需要扩展距离场。 |
| [Muggleee/liquid-glass](https://github.com/Muggleee/liquid-glass/blob/main/src/shaders/fragment.glsl) | `fragment.glsl`。WebGL2 圆形距离、径向 UV 偏移、阴影和高光。 | README 标注 MIT。有在线演示，宿主依赖 Vue/Vite。圆形径向偏移与这里的胶囊、圆角和融合颈部法线不匹配，未引入。 |
| [KhanUnix/WebLG](https://github.com/KhanUnix/WebLG/blob/main/src/shaders/glass.frag) | `glass.frag`。多块镜片 SDF、数值梯度、色散、32 次采样的霜面模糊。 | 包声明 MIT。原生 WebGL 与 Three.js 均可接入。它选择主镜片，当前需要一个连续融合轮廓，也希望中心保持清晰，未引入。 |
| [PavelDoGreat/WebGL-Fluid-Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation/blob/master/script.js) | `script.js` 中的速度与染料平流、压力求解、涡度和投影。 | MIT。适合有色流体扩散，运行多个纹理和 GPU pass。当前以轮廓合并和弹性拖拽为目标，采用 SDF 与现成弹簧库。 |
| glsl-smooth-min | `poly.glsl`。多项式平滑最小值。 | MIT。直接复用到单个距离场，轮廓与法线共享融合结果。 |
| Rebound JS | `rebound.js`。SteppingSimulationLooper、SpringSystem、SpringConfig 与弹簧积分。 | BSD-3-Clause。直接复用阻尼积分，边界碰撞和拉伸由实验代码映射到弹簧状态。 |
| [SVG feDisplacementMap](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/feDisplacementMap) | 根据位移图通道偏移源像素。 | 原生浏览器能力，适合固定纹理的简单位移。共享法线、环境反射和融合轮廓更适合 GLSL，实验室走 WebGL2。 |
