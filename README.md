# WebGPU Voxel Ray Tracer

## Author

Developed by Vedant Vrattikoppa.

Copyright (c) 2026 Vedant Vrattikoppa

## About

This is voxel engine written in JavaScript & WebGPU that renders voxels via ray tracing.
Rays are traced using the 3D DDA (Digital Differential Analyzer) algorithm to traverse the voxel grid efficiently.
It uses the Phong Illumination model for basic lighting followed by advanced features such as
reflections and hard shadows, which are achieved via additional light bounces.

You can fly around the test scene to observe the Phong lighting, hard shadows, and reflections. Direct lighting effects
are computed using a point light source at a specified location within the grid.

The demo can be found [here](https://freddycoppa.github.io/webgpu-voxel-renderer-CS334/).
