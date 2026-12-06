---
title: "每日前沿 · 2026-12-06"
pubDatetime: 2026-12-06T23:59:00+08:00
description: "三项核心更新：vLLM Qwen4 ROCm monokernel、llama.cpp MoE 直读流水线，以及 NeMo RL 的多轮轨迹正确性保护。"
tags: ["learning-daily", "llm-systems", "inference", "training", "rl-infra", "frontier-labs"]
timezone: Asia/Shanghai
hideEditPost: true
---

[打开完整 HTML 报告](/frontier/2026-12-06.html) · [下载完整 HTML](/frontier/LLM-Systems-Research-Daily-2026-12-06.html) · [日期归档](/frontier/)

本期收录 3 项独立工作：vLLM 将 Qwen4 低并发解码压进持久化 FlyDSL launch，llama.cpp 用 direct I/O 与小块流水上传缓解超内存 MoE 的搬运瓶颈，NeMo RL 则为重写历史的 Agentic rollout 增加显式屏蔽。完整报告含条件化实验数字、限制、评分与 Related Work。
