# Fieldnote — Factory DMA Lab

An interactive, static web mini project for PASD Experiment 9: **Simulation of Direct Memory Access (DMA) data transfer**.

## Real-life application

Production equipment can generate continuous readings from temperature, vibration, and pressure sensors. A DMA-capable controller can move these readings from an I/O device into a memory buffer while the CPU keeps running the machine's control and safety checks. When a block completes, the controller can notify the CPU.

This browser demo makes that data path visible. Start a stream, watch the simulated readings and memory buffer, and compare DMA with programmed I/O. The performance values are illustrative teaching values and are not measurements from a physical device or from the YASMIN simulator.

## Run locally

Open `index.html` in a modern browser. There are no build steps, package installs, API keys, or server requirements. The dashboard and simulation logic run locally in the page.

## Deploy on Vercel

1. Put the files in a Git repository and push it to GitHub, GitLab, or Bitbucket.
2. In Vercel, choose **Add New → Project** and import that repository.
3. Leave the framework preset as **Other**. Leave the build command and output directory blank; the project is a static site at the repository root.
4. Deploy. Vercel serves `index.html` and its CSS/JS files directly.

Alternatively, install the Vercel CLI and run `vercel` from this folder, then `vercel --prod` for production deployment.

## Files

- `index.html` — semantic dashboard layout and controls
- `style.css` — responsive visual design
- `app.js` — sensor stream, DMA/programmed-I/O modes, counters, chart, buffer, and event log

## Learning outcomes

- Trace a device → DMA controller → memory data path.
- Compare the CPU load in DMA and programmed-I/O transfer modes.
- Observe block completion, buffer fill, and completion notification events.
- Relate the transfer to factory sensor acquisition and CPU safety monitoring.
