# MuAPI Adobe UXP Plugin (After Effects, Photoshop & Premiere Pro)

An official Adobe UXP (Unified Extensibility Platform) panel plugin for **MuAPI.ai**. This plugin enables designers, video editors, and animators to invoke AI background removal, super-resolution upscaling, text-to-image, image-to-image transformations, and video motion generation directly inside Adobe Creative Cloud apps.

## Related Projects

- [MuAPI](https://muapi.ai) — Unified API for image, video, and audio generation across hundreds of AI models. Browse [specialized apps](https://muapi.ai/docs/specialized-apps) or test models in the [playground](https://muapi.ai/playground).
- [muapi-comfyui](https://github.com/SamurAIGPT/muapi-comfyui) — ComfyUI nodes for the same MuAPI model catalog.

---

## Supported Adobe Host Applications
- **Adobe Photoshop** (v23.0+)
- **Adobe After Effects** (v24.0+)
- **Adobe Premiere Pro** (v24.0+)

---

## Features
1. **Quick AI Utilities**:
   - **Background Removal**: 1-click layer background extraction using MuAPI.
   - **Super Resolution Upscale**: 2x / 4x HD & 4K upscaling of selection.
2. **Image AI**:
   - Text-to-Image & Image-to-Image with FLUX Schnell, FLUX Dev, SDXL Lightning, and SD 3.5 Large.
   - Denoise/Strength slider for fine-grained style transfers.
3. **Video AI**:
   - Keyframe expansion & motion generation powered by Kling 1.6, Runway Gen-3, Luma Dream Machine, and MiniMax Video.
4. **Settings & Diagnostic Telemetry**:
   - Secure local storage of MuAPI bearer keys.
   - Account credit balance inspector.
   - Integrated live diagnostic console & 1-click issue reporting for Beta testing de-risking.

---

## Free Local Testing via UXP Developer Tool (UDT)

You can build and test this plugin locally **without paying any plugin submission fees**:

1. **Install UXP Developer Tool**:
   - Download the free **UXP Developer Tool (UDT)** from the Adobe Creative Cloud Desktop app (under the Utilities / Developer section) or directly from [Adobe Developer Console](https://developer.adobe.com/uxp/).

2. **Add Plugin to UDT**:
   - Open UXP Developer Tool.
   - Click **Add Plugin**.
   - Select the `plugins/adobe-uxp/manifest.json` file in this repository.

3. **Load into Adobe App**:
   - Open Adobe Photoshop, After Effects, or Premiere Pro.
   - In UDT, click the **Actions** (`...`) menu next to `MuAPI AI Studio` and click **Load**.
   - The **MuAPI Studio** panel will immediately appear inside your Adobe host application under `Plugins > MuAPI AI Studio`.

4. **Live Reload & Debugging**:
   - Click **Watch** in UDT for hot-reloading upon file changes.
   - Click **Inspect** to attach Chrome DevTools to inspect DOM elements, network requests, and JavaScript execution.

---

## Packaging & Distribution

### 1. Building `.ccx` Package
- In UDT, click **Package**.
- UDT will output a signed `.ccx` installer package (e.g. `MuAPI_Studio_v1.0.0.ccx`).

### 2. Side-Load Distribution (Direct Download)
- Users can double-click the `.ccx` file to automatically install it via Creative Cloud Desktop.
- No Adobe Exchange listing fee or revenue share is required for side-loaded plugins.

---

## Beta Strategy & Diagnostics
Because Adobe UXP plugins interact with local application layers, unexpected edge cases (e.g., empty selections or document format mismatches) are caught by the integrated diagnostic logging system:
- Access **Settings > Diagnostics Log** to inspect live execution logs.
- Click **Send Error Report to MuAPI** to copy or upload diagnostic trace logs when user issues are reported.
