import { ChatMessage, Language, PathologyCase } from '../types/onco';
import { EVIDENCE_LIBRARY } from './mockData';

export function buildInitialWelcome(
  activeCase: PathologyCase,
  lang: Language,
  mode: 'clinical' | 'plain'
): ChatMessage {
  if (!activeCase.quality.isSufficient) {
    return {
      id: `init-${activeCase.id}-${lang}`,
      sender: 'assistant',
      mode,
      abstained: true,
      timestamp: new Date().toISOString(),
      text:
        lang === 'th'
          ? `เคส **${activeCase.id}** ไม่ผ่านเกณฑ์คุณภาพภาพ (คะแนน **${activeCase.quality.overallScore}/100**, โฟกัส **${activeCase.quality.focusSharpness}/100**) ตามหลัก **“ไม่มีหลักฐาน ไม่สรุป”** ผมจะไม่คาดเดาผลว่า “พบ” หรือ “ไม่พบ” มะเร็ง กรุณาตรวจสอบคำเตือนคุณภาพภาพหรือสั่งสแกนสไลด์ซ้ำครับ`
          : `Case **${activeCase.id}** did not pass the optical quality gate (**${activeCase.quality.overallScore}/100**, focus **${activeCase.quality.focusSharpness}/100**). Under **No Evidence, No Claim**, I abstain from positive or negative conclusions. Please review the QC warnings or request a slide re-scan.`,
      citations: [
        { label: `QC ${activeCase.quality.overallScore}/100`, type: 'quality' },
        { label: 'Abstained', type: 'quality' },
      ],
    };
  }

  const topRoi = activeCase.rois[0];
  return {
    id: `init-${activeCase.id}-${lang}`,
    sender: 'assistant',
    mode,
    timestamp: new Date().toISOString(),
    text:
      lang === 'th'
        ? mode === 'clinical'
          ? `พร้อมช่วยสืบค้นหลักฐานสำหรับเคส **${activeCase.id}** (${activeCase.organLabelTh}) โดยอ้างอิงจากบริเวณที่จัดลำดับสูงสุด **${topRoi.code}** (MIL **${topRoi.milAttentionScore}/100**, ±${topRoi.uncertaintyMargin}%) ทุกคำตอบจะเชื่อมโยงกลับไปยังหลักฐานบนภาพเท่านั้น คุณสามารถคลิกชิปอ้างอิงใต้ข้อความเพื่อกระโดดไปดูตำแหน่งจริงได้ทันทีครับ`
          : `สวัสดีครับ ผมสรุปข้อมูลเคส **${activeCase.id}** ด้วยภาษาสื่อสารเข้าใจง่ายสำหรับพยาบาลและทีมดูแลผู้ป่วยได้ โดยอิงเฉพาะข้อมูลที่มีหลักฐานรองรับจากภาพและผลวัดของแพทย์เท่านั้น ลองถามเช่น “สรุปให้พยาบาล/ผู้ป่วยฟังหน่อย” หรือ “เคสนี้ต้องระวังอะไรบ้าง” ได้ครับ`
        : mode === 'clinical'
        ? `Ready to inspect grounded evidence for **${activeCase.id}** (${activeCase.organLabelEn}), anchored to top-priority **${topRoi.code}** (MIL **${topRoi.milAttentionScore}/100**, ±${topRoi.uncertaintyMargin}%). Every claim includes clickable visual citations.`
        : `Hi — I can explain **${activeCase.id}** in clear, patient-friendly language strictly grounded in the image measurements and pathologist review status.`,
    citations: [
      { label: topRoi.code, type: 'roi', roiId: topRoi.id },
      { label: `QC ${activeCase.quality.overallScore}/100`, type: 'quality' },
    ],
  };
}

export function generateGroundedReply(
  question: string,
  activeCase: PathologyCase,
  lang: Language,
  mode: 'clinical' | 'plain'
): ChatMessage {
  const q = question.toLowerCase();
  // Match explicitly cited ROI (e.g., ROI-2, roi 3) rather than hardcoding ROI-1
  const roiMatch = q.match(/(?:roi|qc)[- ]?(\d+)/i);
  const matchedRoi = roiMatch
    ? activeCase.rois.find(
        (r) =>
          r.code.toLowerCase().endsWith(roiMatch[1]) || r.priorityRank === Number(roiMatch[1])
      )
    : undefined;
  const targetRoi = matchedRoi || activeCase.rois[0];
  const ref = EVIDENCE_LIBRARY.find((r) => r.id === targetRoi?.matchedRefIds[0]);

  // Guardrail for prescription / unsupported treatment advice
  if (
    q.includes('ยา') ||
    q.includes('คีโม') ||
    q.includes('โดส') ||
    q.includes('chemo') ||
    q.includes('prescribe') ||
    q.includes('dosage') ||
    q.includes('dose') ||
    q.includes('รักษาด้วยยาอะไร')
  ) {
    return {
      id: `msg-${Date.now()}-a`,
      sender: 'assistant',
      mode,
      abstained: true,
      timestamp: new Date().toISOString(),
      text:
        lang === 'th'
          ? `**ไม่มีหลักฐานเพียงพอที่จะแนะนำแผนการรักษาหรือสูตรยา** — ระบบ TRACE-CCA วิเคราะห์จากภาพพยาธิวิทยา H&E เท่านั้น ไม่สามารถเข้าถึงผล IHC (ER/PR/HER2), ผลภาพรังสี staging หรือประวัติผู้ป่วยได้ กรุณาให้แพทย์เจ้าของไข้และทีม MDT พิจารณาตามแนวทางเวชปฏิบัติครับ`
          : `**Insufficient evidence for treatment or medication recommendations.** TRACE-CCA analyzes H&E visual morphology only and lacks IHC biomarkers, staging imaging, and full clinical history. Treatment decisions must be made by the attending oncology MDT.`,
      citations: [{ label: 'No Evidence, No Claim', type: 'quality' }],
    };
  }

  // Abstention case handling
  if (!activeCase.quality.isSufficient) {
    return {
      id: `msg-${Date.now()}-a`,
      sender: 'assistant',
      mode,
      abstained: true,
      timestamp: new Date().toISOString(),
      text:
        lang === 'th'
          ? `ไม่สามารถตอบคำถามเชิงวินิจฉัยสำหรับเคส **${activeCase.id}** ได้ครับ เนื่องจากไม่ผ่าน Quality Gate:\n\n• ความคมชัดโฟกัส: **${activeCase.quality.focusSharpness}/100** (เกณฑ์ ≥ 70)\n• สิ่งรบกวน/รอยพับ: **${activeCase.quality.artifactRatio}%** (เกณฑ์ ≤ 10%)\n• ความไม่แน่นอนของโมเดล: **±${activeCase.epistemicUncertainty}%**\n\n**ข้อแนะนำ:** ประสานห้องปฏิบัติการสแกนสไลด์ใหม่ที่กำลังขยาย 20×/40× หรือตรวจสอบบนกล้องจุลทรรศน์จริง`
          : `I cannot answer diagnostic questions for **${activeCase.id}** because it failed the optical Quality Gate:\n\n• Focus sharpness: **${activeCase.quality.focusSharpness}/100** (min 70)\n• Artifact ratio: **${activeCase.quality.artifactRatio}%** (max 10%)\n• Epistemic uncertainty: **±${activeCase.epistemicUncertainty}%**\n\n**Action:** Request a slide re-scan at 20×/40× or inspect directly under optical microscopy.`,
      citations: [
        { label: `Focus ${activeCase.quality.focusSharpness}/100`, type: 'quality' },
        { label: `Artifact ${activeCase.quality.artifactRatio}%`, type: 'quality' },
      ],
    };
  }

  // Specific intent: Why target ROI is prioritized / localized
  if (
    q.includes('ทำไม') ||
    q.includes('ลำดับ') ||
    q.includes('why') ||
    q.includes('priority') ||
    q.includes('localize') ||
    Boolean(roiMatch)
  ) {
    const pleo = targetRoi.concepts.find((c) => c.key === 'pleomorphism');
    const nc = targetRoi.concepts.find((c) => c.key === 'nc_ratio');
    const mit = targetRoi.concepts.find((c) => c.key === 'mitosis');
    const plainIntro =
      mode === 'plain'
        ? lang === 'th'
          ? `สรุปเข้าใจง่ายสำหรับบริเวณ **${targetRoi.code}**: ${targetRoi.summaryTh}\n\n`
          : `In simple terms for **${targetRoi.code}**: ${targetRoi.summaryEn}\n\n`
        : '';
    return {
      id: `msg-${Date.now()}-a`,
      sender: 'assistant',
      mode,
      timestamp: new Date().toISOString(),
      text:
        lang === 'th'
          ? `${plainIntro}**รายละเอียดหลักฐานสำหรับ ${targetRoi.code} (ลำดับที่ #${targetRoi.priorityRank}):**\n\n1. **สัญญาณความสนใจ MIL:** คะแนน **${targetRoi.milAttentionScore}/100** ครอบคลุม ${targetRoi.tileCount} tiles (${targetRoi.areaMm2} มม.²)\n2. **ลักษณะสัณฐานที่วัดได้:**\n   • ความหลากรูปนิวเคลียส: **${pleo?.measuredValue} ${pleo?.unit}**\n   • อัตราส่วน N/C: **${nc?.measuredValue}** (เกณฑ์ปกติ ${nc?.normalRangeLabel})\n   • การแบ่งตัวไมโทซิส: **${mit?.measuredValue} ${mit?.unit}**\n3. **หลักฐานเทียบเคียง:** ${ref ? `ตรงกับเคส **${ref.refCode}** ความคล้ายคลึง **${ref.similarity}%**` : 'อยู่ระหว่างรอจับคู่เคสเพิ่มเติม'}`
          : `${plainIntro}**Grounded rationale for ${targetRoi.code} (Rank #${targetRoi.priorityRank}):**\n\n1. **MIL Attention:** **${targetRoi.milAttentionScore}/100** spanning ${targetRoi.tileCount} tiles (${targetRoi.areaMm2} mm²).\n2. **Measured Morphology:**\n   • Pleomorphism: **${pleo?.measuredValue} ${pleo?.unit}**\n   • N/C Ratio: **${nc?.measuredValue}** (normal ${nc?.normalRangeLabel})\n   • Mitotic Activity: **${mit?.measuredValue} ${mit?.unit}**\n3. **Evidence Grounding:** ${ref ? `Matches **${ref.refCode}** (${ref.similarity}% similarity).` : 'Awaiting additional reference matches.'}`,
      citations: [
        { label: targetRoi.code, type: 'roi', roiId: targetRoi.id },
        ...(nc ? [{ label: `N/C ${nc.measuredValue}`, type: 'metric' as const, roiId: targetRoi.id }] : []),
        ...(mit ? [{ label: `Mitosis ${mit.measuredValue}`, type: 'metric' as const, roiId: targetRoi.id }] : []),
        ...(ref ? [{ label: ref.refCode, type: 'ref' as const, refId: ref.id, roiId: targetRoi.id }] : []),
      ],
    };
  }

  // Specific intent: Limitations / uncertainty query
  if (
    q.includes('จำกัด') ||
    q.includes('ไม่แน่ใจ') ||
    q.includes('ความเสี่ยง') ||
    q.includes('limit') ||
    q.includes('uncertain') ||
    q.includes('verify')
  ) {
    return {
      id: `msg-${Date.now()}-a`,
      sender: 'assistant',
      mode,
      timestamp: new Date().toISOString(),
      text:
        lang === 'th'
          ? `**ขีดจำกัดและความไม่แน่นอนของเคส ${activeCase.id}:**\n\n• **Epistemic Uncertainty รวม:** ±${activeCase.epistemicUncertainty}% (ระดับ${activeCase.epistemicUncertainty < 10 ? 'ต่ำ-ยอมรับได้' : 'ปานกลาง-ควรตรวจละเอียด'})\n• **คุณภาพภาพ:** Focus **${activeCase.quality.focusSharpness}/100**, Stain **${activeCase.quality.stainConsistency}/100**, Artifact **${activeCase.quality.artifactRatio}%**\n• **จุดที่แนะนำให้แพทย์ตรวจซ้ำด้วยตา:** การนับไมโทซิสที่กำลังขยาย 40× และแยกความแตกต่างขอบเขต ADH/DCIS ในกรณีมีหลาย ROI`
          : `**Limitations & Uncertainty for ${activeCase.id}:**\n\n• **Epistemic Uncertainty:** ±${activeCase.epistemicUncertainty}%\n• **Image QC:** Focus **${activeCase.quality.focusSharpness}/100**, Stain **${activeCase.quality.stainConsistency}/100**, Artifact **${activeCase.quality.artifactRatio}%**\n• **Manual Review Recommended:** Confirm candidate mitotic figures at 40× and verify borderline architectural margins.`,
      citations: [
        { label: `±${activeCase.epistemicUncertainty}%`, type: 'quality' },
        { label: `QC ${activeCase.quality.overallScore}/100`, type: 'quality' },
      ],
    };
  }

  // Specific intent: Reference comparison
  if (
    q.includes('อ้างอิง') ||
    q.includes('เทียบ') ||
    q.includes('ref') ||
    q.includes('compare') ||
    q.includes('similar') ||
    q.includes('cbir')
  ) {
    return {
      id: `msg-${Date.now()}-a`,
      sender: 'assistant',
      mode,
      timestamp: new Date().toISOString(),
      text:
        lang === 'th'
          ? ref
            ? `ระบบ Content-Based Image Retrieval (CBIR) ดึงเคสอ้างอิงที่ใกล้เคียงที่สุดสำหรับ **${targetRoi.code}** คือ **${ref.refCode} — ${ref.titleTh}** (ความคล้ายคลึง **${ref.similarity}%**, ยืนยันโดย ${ref.verifiedBy})\n\n• **หมายเหตุผู้เชี่ยวชาญ:** ${ref.consensusNoteTh}\n\nคลิกชิป **${ref.refCode}** ด้านล่างเพื่อเปิดหน้าต่างเปรียบเทียบภาพแบบ Side-by-Side ได้เลยครับ`
            : `ไม่พบเคสอ้างอิงที่ผ่านเกณฑ์ความคล้ายคลึงสำหรับเคสนี้`
          : ref
          ? `Top CBIR match for **${targetRoi.code}** is **${ref.refCode} — ${ref.titleEn}** (**${ref.similarity}%** cosine similarity, verified by ${ref.verifiedBy}).\n\n• **Consensus Note:** ${ref.consensusNoteEn}\n\nClick **${ref.refCode}** below to launch side-by-side comparison.`
          : `No reference prototype exceeded the similarity threshold for this case.`,
      citations: [
        { label: targetRoi.code, type: 'roi', roiId: targetRoi.id },
        ...(ref ? [{ label: ref.refCode, type: 'ref' as const, refId: ref.id, roiId: targetRoi.id }] : []),
      ],
    };
  }

  // Plain language / Nurse handover summary
  if (
    mode === 'plain' ||
    q.includes('พยาบาล') ||
    q.includes('เข้าใจง่าย') ||
    q.includes('ผู้ป่วย') ||
    q.includes('สรุป') ||
    q.includes('nurse') ||
    q.includes('patient') ||
    q.includes('plain') ||
    q.includes('summary')
  ) {
    return {
      id: `msg-${Date.now()}-a`,
      sender: 'assistant',
      mode: 'plain',
      timestamp: new Date().toISOString(),
      text:
        lang === 'th'
          ? `**สรุปเพื่อการสื่อสารทีมพยาบาล / การส่งต่อเคส (${activeCase.id}):**\n\n${activeCase.plainLanguageSummaryTh}\n\n• **สถานะปัจจุบัน:** รอแพทย์พยาธิวิทยายืนยัน ${activeCase.claims.filter((c) => c.status === 'pending').length} ข้อจากทั้งหมด ${activeCase.claims.length} ข้อ\n• **ข้อควรระวัง:** ยังไม่ใช่ผลวินิจฉัยขั้นสุดท้ายจนกว่าแพทย์จะกดยืนยันครบทุกข้อ`
          : `**Care Team / Nurse Handover Summary (${activeCase.id}):**\n\n${activeCase.plainLanguageSummaryEn}\n\n• **Review Status:** ${activeCase.claims.filter((c) => c.status === 'pending').length} of ${activeCase.claims.length} claims awaiting pathologist sign-off.\n• **Safety Note:** Preliminary AI-assisted findings require final physician verification.`,
      citations: [
        { label: targetRoi.code, type: 'roi', roiId: targetRoi.id },
        ...(ref ? [{ label: ref.refCode, type: 'ref' as const, refId: ref.id, roiId: targetRoi.id }] : []),
      ],
    };
  }

  // Default grounded answer
  const firstClaim = activeCase.claims[0];
  return {
    id: `msg-${Date.now()}-a`,
    sender: 'assistant',
    mode,
    timestamp: new Date().toISOString(),
    text:
      lang === 'th'
        ? `จากหลักฐานบนภาพเคส **${activeCase.id}** บริเวณสำคัญที่สุดคือ **${targetRoi.code}** (${targetRoi.titleTh}):\n\n• ${targetRoi.summaryTh}\n• ข้อสรุปหลัก: ${firstClaim?.statementTh || activeCase.primaryFindingTh}\n\nคุณสามารถถามเจาะจงได้ เช่น “ทำไม ROI-1 ถึงสำคัญที่สุด”, “ดูรายละเอียด ROI-2”, “เทียบกับเคสอ้างอิง”, “ขีดจำกัดของเคสนี้” หรือ “สรุปภาษาเข้าใจง่ายสำหรับพยาบาล”`
        : `Based on image evidence in **${activeCase.id}**, the selected finding is **${targetRoi.code}** (${targetRoi.titleEn}):\n\n• ${targetRoi.summaryEn}\n• Key Claim: ${firstClaim?.statementEn || activeCase.primaryFindingEn}\n\nAsk about priority rationale, ROI-2 details, reference comparisons, uncertainty limits, or a nurse-friendly summary.`,
    citations: [
      { label: targetRoi.code, type: 'roi', roiId: targetRoi.id },
      ...(ref ? [{ label: ref.refCode, type: 'ref' as const, refId: ref.id, roiId: targetRoi.id }] : []),
      { label: `QC ${activeCase.quality.overallScore}/100`, type: 'quality' },
    ],
  };
}
