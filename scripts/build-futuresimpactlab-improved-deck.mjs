import fs from "node:fs/promises"
import path from "node:path"
import { Presentation, PresentationFile } from "@oai/artifact-tool"

const SlideWidth = 1280
const SlideHeight = 720
const OutputPath = "outputs/futuresimpactlab-ai-caption-service-2slides-v3.pptx"
const PreviewDir = "outputs/futuresimpactlab-ai-caption-service-preview"

async function readImageBytes(imagePath) {
  const bytes = await fs.readFile(imagePath)
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()))
}

function addText(slide, text, position, style) {
  const shape = slide.shapes.add({
    geometry: "textbox",
    position,
    fill: "none",
    line: { style: "solid", fill: "none", width: 0 },
  })
  shape.text = text
  shape.text.style = style
  return shape
}

function addPanel(slide, position, fill = "#ffffff", stroke = "#d8e4df") {
  return slide.shapes.add({
    geometry: "roundRect",
    position,
    fill,
    line: { style: "solid", fill: stroke, width: 1 },
    borderRadius: "rounded-xl",
  })
}

async function main() {
  await fs.mkdir("outputs", { recursive: true })
  await fs.mkdir(PreviewDir, { recursive: true })

  const qrBytes = await readImageBytes("outputs/pptx-media/image2.png")
  const presenterScreenBytes = await readImageBytes("presentation-assets/service-screens/presenter-viewport.png")
  const audienceScreenBytes = await readImageBytes("presentation-assets/service-screens/audience-viewport.png")

  const presentation = Presentation.create({
    slideSize: { width: SlideWidth, height: SlideHeight },
  })

  const slide1 = presentation.slides.add()
  slide1.background.fill = "#f5faf7"
  addText(
    slide1,
    "QR로 접속해서\n'청중'으로 들어와 주세요",
    { left: 82, top: 168, width: 530, height: 170 },
    { fontSize: 46, bold: true, color: "#10231f" },
  )
  addPanel(slide1, { left: 690, top: 58, width: 510, height: 556 }, "#ffffff", "#cfe0d8")
  slide1.images.add({
    blob: qrBytes,
    contentType: "image/png",
    alt: "청중 입장 QR 코드",
    fit: "contain",
    position: { left: 730, top: 92, width: 430, height: 430 },
  })
  addText(
    slide1,
    "realtime-caption-room.vercel.app/r/main-room",
    { left: 716, top: 540, width: 458, height: 34 },
    { fontSize: 20, color: "#38534b", alignment: "center" },
  )
  slide1.speakerNotes.textFrame.setText([
    "[1장 안내]",
    "참석자에게 QR로 접속한 뒤 역할 선택 화면에서 '청중'을 눌러 달라고 안내합니다.",
    "발표자는 이후 휴대폰 마이크로 실제 발화를 보내고, 청중은 같은 방에서 자막을 확인합니다.",
  ])
  slide1.speakerNotes.setVisible(true)

  const slide2 = presentation.slides.add()
  slide2.background.fill = "#ffffff"
  addText(
    slide2,
    "농·난청인을 위한 AI 문자서비스",
    { left: 64, top: 58, width: 720, height: 60 },
    { fontSize: 42, bold: true, color: "#101918" },
  )
  addText(
    slide2,
    "사람이 직접 지원하기 어려운 발표·교육 현장에 적용합니다.",
    { left: 66, top: 122, width: 750, height: 34 },
    { fontSize: 23, color: "#53615d" },
  )

  addPanel(slide2, { left: 64, top: 184, width: 545, height: 132 }, "#f6faf8", "#d5e4de")
  addText(
    slide2,
    "서비스 흐름",
    { left: 88, top: 202, width: 170, height: 28 },
    { fontSize: 19, bold: true, color: "#0e8f78" },
  )
  addText(
    slide2,
    "발표자 휴대폰 마이크 → 서버 실시간 전사 → 청중 모바일 큰 글씨 자막",
    { left: 88, top: 238, width: 485, height: 62 },
    { fontSize: 24, bold: true, color: "#15231f" },
  )

  addPanel(slide2, { left: 64, top: 336, width: 545, height: 154 }, "#ffffff", "#d5e4de")
  addText(
    slide2,
    "실제 사용 API",
    { left: 88, top: 354, width: 190, height: 28 },
    { fontSize: 19, bold: true, color: "#0e8f78" },
  )
  addText(
    slide2,
    "OpenAI Realtime API: 한국어 음성 실시간 전사\nOpenAI Responses API: 영어·일본어·중국어·베트남어 번역\nWebSocket: 같은 방의 청중에게 자막 즉시 배포",
    { left: 88, top: 388, width: 485, height: 82 },
    { fontSize: 18, color: "#263531" },
  )

  addPanel(slide2, { left: 64, top: 510, width: 545, height: 104 }, "#f6faf8", "#d5e4de")
  addText(
    slide2,
    "외국어 자막 옵션",
    { left: 88, top: 528, width: 220, height: 28 },
    { fontSize: 19, bold: true, color: "#0e8f78" },
  )
  addText(
    slide2,
    "한국어 원문 · English · 日本語 · 中文 · Tiếng Việt",
    { left: 88, top: 564, width: 485, height: 28 },
    { fontSize: 22, bold: true, color: "#10231f" },
  )

  addText(
    slide2,
    "실제 서비스 화면",
    { left: 660, top: 184, width: 420, height: 32 },
    { fontSize: 24, bold: true, color: "#0e8f78" },
  )

  addPanel(slide2, { left: 650, top: 232, width: 258, height: 354 }, "#ffffff", "#d5e4de")
  slide2.images.add({
    blob: presenterScreenBytes,
    contentType: "image/png",
    alt: "발표자 화면",
    fit: "cover",
    crop: { left: 0, top: 0, right: 0, bottom: 0.34 },
    geometry: "roundRect",
    borderRadius: "rounded-lg",
    position: { left: 670, top: 260, width: 218, height: 292 },
  })
  addText(
    slide2,
    "발표자",
    { left: 690, top: 594, width: 178, height: 28 },
    { fontSize: 20, bold: true, color: "#10231f", alignment: "center" },
  )

  addPanel(slide2, { left: 940, top: 232, width: 258, height: 354 }, "#ffffff", "#d5e4de")
  slide2.images.add({
    blob: audienceScreenBytes,
    contentType: "image/png",
    alt: "청중 화면",
    fit: "cover",
    crop: { left: 0, top: 0, right: 0, bottom: 0.34 },
    geometry: "roundRect",
    borderRadius: "rounded-lg",
    position: { left: 960, top: 260, width: 218, height: 292 },
  })
  addText(
    slide2,
    "청중",
    { left: 980, top: 594, width: 178, height: 28 },
    { fontSize: 20, bold: true, color: "#10231f", alignment: "center" },
  )
  addText(
    slide2,
    "FuturesImpactLAB · realtime-caption-room.vercel.app",
    { left: 64, top: 640, width: 620, height: 26 },
    { fontSize: 17, bold: true, color: "#0e8f78" },
  )
  slide2.speakerNotes.textFrame.setText([
    "[2장 설명]",
    "이 서비스는 문자통역 장비 소개가 아니라 농·난청인을 위한 AI 문자서비스 MVP입니다.",
    "기존에는 사람이 직접 문자지원을 제공하는 경우가 많지만, 모든 발표와 교육 현장에 인력을 배치하기 어렵습니다.",
    "우리는 발표자 휴대폰 음성을 OpenAI Realtime API로 전사하고, OpenAI Responses API로 영어·일본어·중국어·베트남어 후처리 번역을 제공합니다.",
    "WebSocket으로 같은 방의 청중에게 큰 글씨 자막을 배포해 지원 공백이 있는 현장에 적용해보고자 합니다.",
  ])
  slide2.speakerNotes.setVisible(true)

  for (const [index, slide] of presentation.slides.items.entries()) {
    const preview = await presentation.export({ slide, format: "png", scale: 1.5 })
    await writeBlob(path.join(PreviewDir, `slide-${index + 1}.png`), preview)
    const layout = await slide.export({ format: "layout" })
    await fs.writeFile(path.join(PreviewDir, `slide-${index + 1}.layout.json`), await layout.text())
  }

  const montage = await presentation.export({ format: "webp", montage: true, scale: 1 })
  await writeBlob(path.join(PreviewDir, "montage.webp"), montage)
  const pptx = await PresentationFile.exportPptx(presentation)
  await pptx.save(OutputPath)
  console.log(JSON.stringify({ output: OutputPath, previewDir: PreviewDir }, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
