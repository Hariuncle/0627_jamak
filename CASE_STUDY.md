---
team_name: "FuturesImpactLAB"
project_name: "FuturesImpactLAB"
created_date: "2026-06-27"
event: "Codex Impact Workshop"
version: "1"
---
# 실시간 발표 자막 접근성 MVP

## 사례 메타데이터
- 사례 ID: impact-agent-20260627-futures-impact-lab-realtime-caption
- 공개 범위: 배포 URL과 더미 데모 화면은 공개 가능. 실제 발표 음성 내용은 현장 동의 범위에 따른다.
- 분야: 접근성, 교육, 행사
- 재사용 수준: 다른 발표, 강의, 워크숍 현장에 템플릿 재사용 가능

## 문제 요약
농난청 청중은 발표 현장에서 음성 정보에 즉시 접근하기 어렵고, 별도 속기나 장비가 없으면 내용을 놓치기 쉽다.

## 기존 방식
발표 음성은 현장에만 전달되고, 청중은 내용을 듣거나 뒤늦게 확인해야 했다.

## AI 에이전트 워크플로
발표자의 휴대폰 음성을 서버로 보내 OpenAI Realtime으로 전사하고, 같은 방의 청중에게 WebSocket으로 자막을 배포한다.

## 사람 검토
운영자는 발표 전 마이크 권한, 방 연결, 청중 화면 자막 표시 여부를 확인한다.

## 사용 도구
Bun, Vite, React, Hono, WebSocket, OpenAI Realtime API, Vercel

## MVP 결과물
https://realtime-caption-room.vercel.app 에 배포된 QR 기반 실시간 자막 웹앱

## 성공 기준
발표자가 방을 만들고 청중이 QR로 들어와 발표 음성이 몇 초 안에 큰 글씨 자막으로 표시된다.

## 배운 점
3시간 MVP에서는 장기 저장보다 QR 입장, 마이크 송출, 청중 자막 표시라는 세로 흐름을 끝까지 연결하는 것이 가장 중요했다.

## 재사용 가이드
발표, 교육, 워크숍 현장에서 같은 방 생성/QR 입장/실시간 자막 구조를 재사용할 수 있다.

## 익명화와 공개 제외
API key, 계정 정보, 실제 민감 발화 내용은 공개 산출물에 넣지 않는다.
