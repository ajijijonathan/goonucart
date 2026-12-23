export interface ProhibitedCheckResult {
  blocked: boolean;
  reason?: string;
  matchedCategory?: string;
}

interface ProhibitedRule {
  category: string;
  reason: string;
  patterns: RegExp[];
}

const PROHIBITED_RULES: ProhibitedRule[] = [
  {
    category: "drugs",
    reason: "Controlled substances, hard drugs, and illicit pharmaceuticals are prohibited on goonucart.",
    patterns: [
      /\b(cocaine|heroin|methamphetamine|crystal\s*meth|ecstasy|mdma|lsd|fentanyl)\b/i,
      /\b(marijuana|cannabis|weed\s+for\s+sale|skunk\s+weed|loud\s+weed|colorado\s+drug|colos\s+drug)\b/i,
      /\b(tramadol|codeine\s+syrup|rohypnol|refnol|molly\s+pills)\b/i,
    ],
  },
  {
    category: "weapons",
    reason: "Firearms, ammunition, knives for combat, and dangerous weapons are strictly prohibited.",
    patterns: [
      /\b(firearm|handgun|pistol|revolver|shotgun|ak-?47|rifle|ammunition|live\s+bullets)\b/i,
      /\b(switchblade|brass\s+knuckles|taser\s+gun|stun\s+gun|explosives|grenade)\b/i,
    ],
  },
  {
    category: "exam_malpractice",
    reason: "Exam malpractice materials, leaked papers, impersonation, and essay/project mills violate campus rules.",
    patterns: [
      /\b(exam\s+expo|waec\s+runs|jamb\s+runs|neco\s+runs|leaked\s+exam|exam\s+malpractice)\b/i,
      /\b(write\s+exam\s+for\s+you|impersonat(e|ion)\s+in\s+exam|spy\s+earpiece\s+for\s+exam)\b/i,
      /\b(fake\s+transcript|forged\s+certificate|fake\s+school\s+id|fake\s+student\s+id)\b/i,
    ],
  },
  {
    category: "stolen_or_fraud",
    reason: "Stolen goods, hacked accounts, and fraudulent items are strictly prohibited.",
    patterns: [
      /\b(stolen\s+(phone|laptop|iphone|macbook|bike|car|goods))\b/i,
      /\b(icloud\s+bypass\s+service|carding|cc\s+dumps|yahoo\s+format|bank\s+logs|fullz)\b/i,
      /\b(counterfeit\s+(naira|notes|money|currency)|fake\s+currency)\b/i,
    ],
  },
];

export function checkProhibitedContent(...fields: string[]): ProhibitedCheckResult {
  const combined = fields.filter(Boolean).join(" \n ");
  for (const rule of PROHIBITED_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(combined)) {
        return {
          blocked: true,
          reason: rule.reason,
          matchedCategory: rule.category,
        };
      }
    }
  }
  return { blocked: false };
}
