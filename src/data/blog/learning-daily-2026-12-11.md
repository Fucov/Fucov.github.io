---
title: "每日前沿 · 2026-12-11"
pubDatetime: 2026-12-11T23:59:00+08:00
description: "九项核心进展：生产 MoE 解码、KV Cache 编译、GPU 带宽隔离、异步多版本 Rollout 与长上下文 RL 稀疏模式重放。"
tags: ["learning-daily", "llm-systems", "inference", "training", "rl-infra", "frontier-labs"]
timezone: Asia/Shanghai
hideEditPost: true
---

[打开完整 HTML 报告](/frontier/2026-12-11.html) · [下载完整 HTML](/frontier/LLM-Systems-Research-Daily-2026-12-11.html) · [日期归档](/frontier/)

本期收录 9 项独立工作。重点包括：CoRoll 让多个策略版本共享同一 rollout 实例；GC-ECO 在 8–32×GB200 与生产 SGLang 流量中联合专家共置、分层均衡和在线路由；KVCC 用 DSL/编译器把 14 种 KV Cache 优化接入未修改的 vLLM 与 SGLang。完整报告严格区分 v1 提交日与首次公共列表日，并提供条件化实验数字、评分、限制、实验室信号与 Related Work。
