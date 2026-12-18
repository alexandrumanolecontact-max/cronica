import React, { useEffect, useId, useState } from 'react';
import {
  EXERCISE_SCENES,
  type AthletePose,
  type ExercisePropType,
  type ExerciseSceneId,
  type MuscleHighlight,
  type Pt,
} from '../../data/exercisePoses';

interface ExerciseIllustrationSvgProps {
  sceneId: ExerciseSceneId;
  animated?: boolean;
  className?: string;
  compact?: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

function mixPt(a: Pt, b: Pt, f: number): Pt {
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

function lerpPose(a: AthletePose, b: AthletePose, t: number): AthletePose {
  return {
    head: lerpPt(a.head, b.head, t),
    neck: lerpPt(a.neck, b.neck, t),
    lShoulder: lerpPt(a.lShoulder, b.lShoulder, t),
    rShoulder: lerpPt(a.rShoulder, b.rShoulder, t),
    lElbow: lerpPt(a.lElbow, b.lElbow, t),
    rElbow: lerpPt(a.rElbow, b.rElbow, t),
    lWrist: lerpPt(a.lWrist, b.lWrist, t),
    rWrist: lerpPt(a.rWrist, b.rWrist, t),
    pelvis: lerpPt(a.pelvis, b.pelvis, t),
    lHip: lerpPt(a.lHip, b.lHip, t),
    rHip: lerpPt(a.rHip, b.rHip, t),
    lKnee: lerpPt(a.lKnee, b.lKnee, t),
    rKnee: lerpPt(a.rKnee, b.rKnee, t),
    lAnkle: lerpPt(a.lAnkle, b.lAnkle, t),
    rAnkle: lerpPt(a.rAnkle, b.rAnkle, t),
    facing: t < 0.5 ? a.facing : b.facing,
  };
}

/**
 * Computes a smooth tapered anatomical capsule SVG path between two joints (r1 → r2)
 * so limbs look like illustrated musculature rather than stick lines.
 */
function taperedCapsulePath(p1: Pt, p2: Pt, r1: number, r2: number): string {
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.5) {
    return `M ${p1[0] - r1} ${p1[1]} A ${r1} ${r1} 0 1 0 ${p1[0] + r1} ${p1[1]} A ${r1} ${r1} 0 1 0 ${p1[0] - r1} ${p1[1]} Z`;
  }
  // Outward clockwise normal in SVG (y-down) coordinates so arc sweep=1 rounds OUTWARD smoothly
  const nx = dy / len;
  const ny = -dx / len;
  const ax = p1[0] + nx * r1;
  const ay = p1[1] + ny * r1;
  const bx = p2[0] + nx * r2;
  const by = p2[1] + ny * r2;
  const cx = p2[0] - nx * r2;
  const cy = p2[1] - ny * r2;
  const dx2 = p1[0] - nx * r1;
  const dy2 = p1[1] - ny * r1;
  return [
    `M ${ax.toFixed(1)} ${ay.toFixed(1)}`,
    `L ${bx.toFixed(1)} ${by.toFixed(1)}`,
    `A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 1 ${cx.toFixed(1)} ${cy.toFixed(1)}`,
    `L ${dx2.toFixed(1)} ${dy2.toFixed(1)}`,
    `A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${ax.toFixed(1)} ${ay.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function renderBackgroundProps(props: ExercisePropType[]) {
  return (
    <g>
      {/* Subtle Floor Baseline */}
      <line x1="22" y1="264" x2="338" y2="264" stroke="#DDD1BC" strokeWidth="1.5" strokeLinecap="round" />

      {/* Back Wall (full rear architectural plane for front-facing Wall Angels) */}
      {props.includes('wall_back') && (
        <g>
          <rect x="64" y="18" width="232" height="246" rx="4" fill="#EFE7D6" stroke="#C5B69D" strokeWidth="1.5" />
          <rect x="64" y="246" width="232" height="18" fill="#E3D6BE" stroke="#C5B69D" strokeWidth="1" />
        </g>
      )}

      {/* Wall Left */}
      {props.includes('wall_left') && (
        <g>
          <rect x="24" y="18" width="66" height="246" fill="#EFE7D6" stroke="#BEB099" strokeWidth="1.5" />
          <line x1="90" y1="18" x2="90" y2="264" stroke="#7E6E5A" strokeWidth="2.5" />
          <rect x="24" y="246" width="66" height="18" fill="#E2D5BE" />
        </g>
      )}

      {/* Wall Right */}
      {props.includes('wall_right') && (
        <g>
          <rect x="270" y="18" width="66" height="246" fill="#EFE7D6" stroke="#BEB099" strokeWidth="1.5" />
          <line x1="270" y1="18" x2="270" y2="264" stroke="#7E6E5A" strokeWidth="2.5" />
          <rect x="270" y="246" width="66" height="18" fill="#E2D5BE" />
        </g>
      )}

      {/* Doorframe */}
      {props.includes('doorframe') && (
        <g>
          <rect x="164" y="16" width="22" height="248" fill="#D9C5A3" stroke="#5A4837" strokeWidth="2" rx="2" />
          <line x1="175" y1="16" x2="175" y2="264" stroke="#B79E78" strokeWidth="1.2" />
        </g>
      )}

      {/* Yoga Mat */}
      {props.includes('mat') && (
        <path
          d="M 42 260 L 318 260 L 326 266 L 34 266 Z"
          fill="#8E897E"
          stroke="#4A443C"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}

      {/* Folded Cushioned Yoga Mat (for knee comfort!) */}
      {props.includes('folded_mat') && (
        <g>
          <path
            d="M 48 259 L 312 259 L 318 265 L 42 265 Z"
            fill="#8E897E"
            stroke="#4A443C"
            strokeWidth="1.3"
          />
          <rect x="112" y="251" width="64" height="9" rx="3" fill="#6F7F71" stroke="#3D4C3F" strokeWidth="1.4" />
        </g>
      )}

      {/* Low Step / Plate (5–15 cm) */}
      {props.includes('step_low') && (
        <g>
          <rect x="132" y="236" width="66" height="28" rx="4" fill="#A99982" stroke="#473D32" strokeWidth="1.8" />
          <rect x="132" y="236" width="66" height="7" rx="2" fill="#5D554D" stroke="#3A2F27" strokeWidth="1.4" />
        </g>
      )}

      {/* Clock Reach Compass Ellipse on Floor */}
      {props.includes('clock_ring') && (
        <g opacity="0.65">
          <ellipse cx="174" cy="256" rx="98" ry="14" fill="none" stroke="#B59B74" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="174" cy="242" r="2.8" fill="#C6583C" />
          <circle cx="272" cy="256" r="2.8" fill="#C6583C" />
          <circle cx="174" cy="270" r="2.8" fill="#C6583C" />
          <circle cx="76" cy="256" r="2.8" fill="#C6583C" />
        </g>
      )}

      {/* Flat Weight Bench — Center */}
      {props.includes('bench_flat') && (
        <g>
          <rect x="122" y="186" width="116" height="16" rx="5" fill="#5D554D" stroke="#3A2F27" strokeWidth="1.8" />
          <rect x="136" y="202" width="12" height="58" fill="#B8B0A3" stroke="#3A2F27" strokeWidth="1.6" />
          <rect x="212" y="202" width="12" height="58" fill="#B8B0A3" stroke="#3A2F27" strokeWidth="1.6" />
          <rect x="126" y="256" width="32" height="7" rx="2" fill="#4A433C" />
          <rect x="202" y="256" width="32" height="7" rx="2" fill="#4A433C" />
        </g>
      )}

      {/* Flat Weight Bench — Left (Hip Thrust, Bulgarian Split Squat) */}
      {props.includes('bench_flat_left') && (
        <g>
          <rect x="34" y="186" width="106" height="16" rx="5" fill="#5D554D" stroke="#3A2F27" strokeWidth="1.8" />
          <rect x="48" y="202" width="11" height="58" fill="#B8B0A3" stroke="#3A2F27" strokeWidth="1.6" />
          <rect x="114" y="202" width="11" height="58" fill="#B8B0A3" stroke="#3A2F27" strokeWidth="1.6" />
          <rect x="40" y="256" width="28" height="7" rx="2" fill="#4A433C" />
          <rect x="106" y="256" width="28" height="7" rx="2" fill="#4A433C" />
        </g>
      )}

      {/* Flat Weight Bench — Right (Step-Up, Bench Thoracic Extension) */}
      {props.includes('bench_flat_right') && (
        <g>
          <rect x="202" y="196" width="122" height="16" rx="5" fill="#5D554D" stroke="#3A2F27" strokeWidth="1.8" />
          <rect x="218" y="212" width="11" height="48" fill="#B8B0A3" stroke="#3A2F27" strokeWidth="1.6" />
          <rect x="296" y="212" width="11" height="48" fill="#B8B0A3" stroke="#3A2F27" strokeWidth="1.6" />
          <rect x="208" y="256" width="30" height="7" rx="2" fill="#4A433C" />
          <rect x="286" y="256" width="30" height="7" rx="2" fill="#4A433C" />
        </g>
      )}

      {/* 30-Degree Incline Weight Bench (Prone Y-T-W) */}
      {props.includes('bench_30') && (
        <g>
          <polygon points="116,204 232,126 240,138 124,216" fill="#5D554D" stroke="#3A2F27" strokeWidth="1.8" />
          <line x1="196" y1="164" x2="218" y2="258" stroke="#B8B0A3" strokeWidth="9" strokeLinecap="round" />
          <line x1="196" y1="164" x2="218" y2="258" stroke="#3A2F27" strokeWidth="1.6" />
          <line x1="138" y1="204" x2="122" y2="258" stroke="#B8B0A3" strokeWidth="9" strokeLinecap="round" />
          <rect x="108" y="256" width="128" height="7" rx="3" fill="#4A433C" />
        </g>
      )}

      {/* Fitronic D6000 Motorized Incline Treadmill */}
      {props.includes('treadmill') && (
        <g>
          {/* Incline Deck */}
          <polygon points="74,254 274,198 280,214 78,264" fill="#4F4943" stroke="#2D2620" strokeWidth="2" />
          <line x1="84" y1="251" x2="268" y2="201" stroke="#857B70" strokeWidth="2.5" strokeDasharray="8 6" />
          {/* Console Upright Post & Screen */}
          <path d="M 262 204 L 278 106 L 292 106 L 276 206 Z" fill="#B8B0A3" stroke="#3A2F27" strokeWidth="1.8" />
          <path d="M 232 132 L 276 116" stroke="#5D554D" strokeWidth="6" strokeLinecap="round" />
          <polygon points="264,90 306,82 308,108 266,112" fill="#3A332D" stroke="#231D18" strokeWidth="1.8" />
          <rect x="272" y="93" width="26" height="10" rx="2" fill="#8CC49E" opacity="0.8" />
          {/* Front Wheel Foot */}
          <circle cx="272" cy="256" r="8" fill="#3D3630" />
          <line x1="272" y1="212" x2="272" y2="256" stroke="#6E655B" strokeWidth="6" />
        </g>
      )}
    </g>
  );
}

function renderDumbbellAt(pt: Pt, small = false) {
  const w = small ? 12 : 17;
  const h = small ? 10 : 16;
  return (
    <g transform={`translate(${pt[0].toFixed(1)}, ${pt[1].toFixed(1)})`}>
      <line x1={-w} y1="0" x2={w} y2="0" stroke="#3A2F27" strokeWidth="3.5" strokeLinecap="round" />
      <rect x={-w - 2} y={-h / 2} width={small ? 6 : 8} height={h} rx="2.5" fill="#4B453F" stroke="#26201B" strokeWidth="1.4" />
      <rect x={w - (small ? 4 : 6)} y={-h / 2} width={small ? 6 : 8} height={h} rx="2.5" fill="#4B453F" stroke="#26201B" strokeWidth="1.4" />
    </g>
  );
}

function renderEzBarAtHips(pelvis: Pt) {
  return (
    <g transform={`translate(${pelvis[0].toFixed(1)}, ${(pelvis[1] - 6).toFixed(1)})`}>
      <rect x="-14" y="-8" width="28" height="16" rx="5" fill="#7D756A" stroke="#3A2F27" strokeWidth="1.4" />
      <circle cx="0" cy="0" r="19" fill="#524B44" stroke="#2A231E" strokeWidth="2" />
      <circle cx="0" cy="0" r="11" fill="#6B6259" stroke="#2A231E" strokeWidth="1.2" />
      <circle cx="0" cy="0" r="3.5" fill="#CFC7B8" />
    </g>
  );
}

function renderMuscleHighlights(pose: AthletePose, highlights: MuscleHighlight[]) {
  const glow = (pt: Pt, rx: number, ry: number, rot = 0) => (
    <ellipse
      cx={pt[0]}
      cy={pt[1]}
      rx={rx}
      ry={ry}
      transform={`rotate(${rot.toFixed(1)} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)})`}
      fill="#C95D42"
      opacity="0.48"
    />
  );

  const torsoMid = mixPt(pose.neck, pose.pelvis, 0.48);
  const upperBackMid = mixPt(pose.neck, pose.pelvis, 0.3);
  const quadMidR = mixPt(pose.rHip, pose.rKnee, 0.55);
  const quadMidL = mixPt(pose.lHip, pose.lKnee, 0.55);
  const vmoPtR = mixPt(pose.rHip, pose.rKnee, 0.84);
  const vmoPtL = mixPt(pose.lHip, pose.lKnee, 0.84);
  const calfMidR = mixPt(pose.rKnee, pose.rAnkle, 0.42);
  const angleRThigh = (Math.atan2(pose.rKnee[1] - pose.rHip[1], pose.rKnee[0] - pose.rHip[0]) * 180) / Math.PI;
  const angleRShin = (Math.atan2(pose.rAnkle[1] - pose.rKnee[1], pose.rAnkle[0] - pose.rKnee[0]) * 180) / Math.PI;
  const angleTorso = (Math.atan2(pose.pelvis[1] - pose.neck[1], pose.pelvis[0] - pose.neck[0]) * 180) / Math.PI;

  return (
    <g className="pointer-events-none">
      {highlights.includes('glutes') && glow(pose.rHip, 15, 11, angleTorso)}
      {highlights.includes('outer_hip') && glow(pose.rHip, 13, 13, 0)}
      {highlights.includes('hamstrings') && glow(mixPt(pose.rHip, pose.rKnee, 0.48), 18, 8, angleRThigh)}
      {highlights.includes('quads') && (
        <>
          {glow(quadMidR, 17, 9, angleRThigh)}
          {pose.facing === 'front' && glow(quadMidL, 16, 8.5, 90)}
        </>
      )}
      {highlights.includes('vmo') && (
        <>
          {glow(vmoPtR, 10, 8, angleRThigh)}
          {pose.facing === 'front' && glow(vmoPtL, 10, 8, 90)}
        </>
      )}
      {highlights.includes('calves') && glow(calfMidR, 14, 7.5, angleRShin)}
      {highlights.includes('core') && glow(mixPt(torsoMid, pose.pelvis, 0.35), 16, 11, angleTorso)}
      {highlights.includes('upper_back') && glow(upperBackMid, 16, 12, angleTorso)}
      {highlights.includes('chest') && glow(mixPt(pose.lShoulder, pose.rShoulder, 0.5), 16, 10, 0)}
      {highlights.includes('shoulders') && (
        <>
          {glow(pose.rShoulder, 11, 10, 0)}
          {pose.facing === 'front' && glow(pose.lShoulder, 11, 10, 0)}
        </>
      )}
      {highlights.includes('hip_flexor') && glow(mixPt(pose.pelvis, pose.lKnee, 0.3), 13, 8, angleRThigh)}
      {highlights.includes('neck') && glow(pose.neck, 9, 8, 0)}
    </g>
  );
}

function renderAthletePose(
  p: AthletePose,
  props: ExercisePropType[],
  highlights: MuscleHighlight[],
  isGhost = false
) {
  const ink = '#3A2F27';
  const skinNear = '#EAC5A5';
  const skinFar = '#D8AF8C';
  const shirtNear = '#C8BDB0';
  const shirtFar = '#B5A99B';
  const shortsNear = '#4B6750';
  const shortsFar = '#3B523F';
  const shoeFill = '#F0EAE0';
  const shoeSole = '#7E7264';
  const hair = '#4A3626';

  const drawShoe = (knee: Pt, ankle: Pt, far: boolean) => {
    const dir = p.facing === 'left' ? -1 : p.facing === 'front' ? (far ? -0.45 : 0.45) : 1;
    const footLen = p.facing === 'front' ? 13 : 19;
    const dx = dir * footLen;
    const dy = p.facing === 'up' || p.facing === 'down' ? (ankle[1] < 245 ? -7 : 3) : 4;
    const angle = p.facing === 'up' && ankle[1] < 235
      ? (Math.atan2(ankle[1] - knee[1], ankle[0] - knee[0]) * 180) / Math.PI - 65
      : 0;
    return (
      <g transform={`translate(${ankle[0].toFixed(1)}, ${ankle[1].toFixed(1)}) rotate(${angle.toFixed(1)})`}>
        <path
          d={`M ${(-6 * (dir < 0 ? -1 : 1)).toFixed(1)} -4 Q ${(dx * 0.5).toFixed(1)} -7 ${(dx + 4 * (dir < 0 ? -1 : 1)).toFixed(1)} ${dy} L ${(dx + 4 * (dir < 0 ? -1 : 1)).toFixed(1)} ${dy + 5} L ${(-7 * (dir < 0 ? -1 : 1)).toFixed(1)} ${dy + 5} Z`}
          fill={far ? '#DFD7C8' : shoeFill}
          stroke={ink}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <line
          x1={-7 * (dir < 0 ? -1 : 1)}
          y1={dy + 4.5}
          x2={dx + 4 * (dir < 0 ? -1 : 1)}
          y2={dy + 4.5}
          stroke={shoeSole}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    );
  };

  const drawLeg = (hip: Pt, knee: Pt, ankle: Pt, far: boolean) => {
    const shortsEnd = mixPt(hip, knee, 0.56);
    const skin = far ? skinFar : skinNear;
    const shorts = far ? shortsFar : shortsNear;
    return (
      <g>
        {/* Shin */}
        <path d={taperedCapsulePath(knee, ankle, 8.2, 5.4)} fill={skin} stroke={ink} strokeWidth="1.6" />
        {/* Lower Thigh Skin */}
        <path d={taperedCapsulePath(hip, knee, 12.2, 8.4)} fill={skin} stroke={ink} strokeWidth="1.6" />
        {/* Forest-Green Athletic Shorts Sleeve */}
        <path d={taperedCapsulePath(hip, shortsEnd, 13.6, 11.4)} fill={shorts} stroke={ink} strokeWidth="1.6" />
        {/* Shoe */}
        {drawShoe(knee, ankle, far)}
      </g>
    );
  };

  const drawArm = (shoulder: Pt, elbow: Pt, wrist: Pt, far: boolean) => {
    const sleeveEnd = mixPt(shoulder, elbow, 0.42);
    const skin = far ? skinFar : skinNear;
    const shirt = far ? shirtFar : shirtNear;
    return (
      <g>
        {/* Forearm */}
        <path d={taperedCapsulePath(elbow, wrist, 6.8, 4.8)} fill={skin} stroke={ink} strokeWidth="1.5" />
        {/* Upper Arm */}
        <path d={taperedCapsulePath(shoulder, elbow, 9.2, 6.8)} fill={skin} stroke={ink} strokeWidth="1.5" />
        {/* Short T-Shirt Sleeve */}
        <path d={taperedCapsulePath(shoulder, sleeveEnd, 10.6, 8.8)} fill={shirt} stroke={ink} strokeWidth="1.5" />
        {/* Hand */}
        <circle cx={wrist[0]} cy={wrist[1]} r="5" fill={skin} stroke={ink} strokeWidth="1.4" />
      </g>
    );
  };

  // Torso polygon: connects shoulders and pelvis smoothly
  const isFront = p.facing === 'front';
  const torsoPath = isFront
    ? `M ${p.lShoulder[0] - 5} ${p.lShoulder[1] - 4} L ${p.rShoulder[0] + 5} ${p.rShoulder[1] - 4} L ${p.rHip[0] + 4} ${p.rHip[1] + 4} L ${p.lHip[0] - 4} ${p.lHip[1] + 4} Z`
    : taperedCapsulePath(mixPt(p.lShoulder, p.rShoulder, 0.5), p.pelvis, 14.5, 13.2);

  // Shorts waistband / pelvis bridge
  const pelvisBridge = isFront
    ? `M ${p.lHip[0] - 7} ${p.lHip[1] - 6} L ${p.rHip[0] + 7} ${p.rHip[1] - 6} L ${p.rHip[0] + 9} ${p.rHip[1] + 10} L ${p.lHip[0] - 9} ${p.lHip[1] + 10} Z`
    : taperedCapsulePath(mixPt(p.pelvis, p.neck, 0.14), p.pelvis, 13.2, 14.0);

  // Head + short dark hair cap
  const hairAngle = p.facing === 'left' ? -15 : p.facing === 'up' ? -75 : p.facing === 'down' ? 70 : 12;

  return (
    <g opacity={isGhost ? 0.24 : 1}>
      {/* Far Arm & Far Leg (behind torso) */}
      {drawArm(p.lShoulder, p.lElbow, p.lWrist, true)}
      {!isGhost && (props.includes('db_both') || props.includes('db_far')) && renderDumbbellAt(p.lWrist, false)}
      {!isGhost && props.includes('db_2kg_both') && renderDumbbellAt(p.lWrist, true)}
      {drawLeg(p.lHip, p.lKnee, p.lAnkle, true)}

      {/* Neck */}
      <path d={taperedCapsulePath(p.head, p.neck, 6.2, 7.2)} fill={skinNear} stroke={ink} strokeWidth="1.4" />

      {/* Torso Athletic T-Shirt */}
      <path d={torsoPath} fill={shirtNear} stroke={ink} strokeWidth="1.7" strokeLinejoin="round" />

      {/* Pelvis / Shorts Waistband */}
      <path d={pelvisBridge} fill={shortsNear} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />

      {/* Rolled Towel Between Knees (Wall Sit) */}
      {!isGhost && props.includes('towel_knee') && (
        <ellipse cx={p.rKnee[0] - 8} cy={p.rKnee[1] - 2} rx="10" ry="7" fill="#F4EDE0" stroke="#7A6D5C" strokeWidth="1.5" />
      )}

      {/* Near Leg */}
      {drawLeg(p.rHip, p.rKnee, p.rAnkle, false)}

      {/* Anatomical Terracotta Muscle Highlights (solid pose only) */}
      {!isGhost && renderMuscleHighlights(p, highlights)}

      {/* Equipment at Hips (Hip Thrust EZ-Bar or Single-Leg Dumbbell) */}
      {!isGhost && props.includes('ezbar_hips') && renderEzBarAtHips(p.pelvis)}
      {!isGhost && props.includes('db_hip') && renderDumbbellAt([p.pelvis[0] + 4, p.pelvis[1] - 8], false)}

      {/* Sculpted Head + Short Dark Hair */}
      <g transform={`translate(${p.head[0].toFixed(1)}, ${p.head[1].toFixed(1)}) rotate(${hairAngle})`}>
        <circle cx="0" cy="0" r="14" fill={skinNear} stroke={ink} strokeWidth="1.7" />
        {/* Hair cap */}
        <path
          d={
            p.facing === 'front'
              ? 'M -13.5 -3 C -13 -16, 13 -16, 13.5 -3 C 9 -9, -9 -9, -13.5 -3 Z'
              : p.facing === 'left'
                ? 'M -12 -6 C -6 -16, 13 -15, 14 -1 C 12 4, 8 7, 5 4 C 3 -4, -5 -7, -12 -6 Z'
                : 'M 12 -6 C 6 -16, -13 -15, -14 -1 C -12 4, -8 7, -5 4 C -3 -4, 5 -7, 12 -6 Z'
          }
          fill={hair}
          stroke={ink}
          strokeWidth="1.2"
        />
      </g>

      {/* Near Arm (in front of torso) */}
      {drawArm(p.rShoulder, p.rElbow, p.rWrist, false)}
      {!isGhost && (props.includes('db_both') || props.includes('db_near')) && renderDumbbellAt(p.rWrist, false)}
      {!isGhost && props.includes('db_2kg_both') && renderDumbbellAt(p.rWrist, true)}
    </g>
  );
}

export const ExerciseIllustrationSvg: React.FC<ExerciseIllustrationSvgProps> = ({
  sceneId,
  animated = false,
  className = '',
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const scene = EXERCISE_SCENES[sceneId];
  const [phaseT, setPhaseT] = useState(1);

  useEffect(() => {
    if (!animated) {
      setPhaseT(1);
      return;
    }
    let rafId = 0;
    const cycle = scene.cycleMs || 2600;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTs) % cycle;
      const u = elapsed / cycle;
      // Smooth athletic tempo: 0..0.15 pause at start, 0.15..0.48 move to finish, 0.48..0.68 pause at finish, 0.68..1.0 return smoothly
      let t = 0;
      if (u < 0.15) {
        t = 0;
      } else if (u < 0.48) {
        const local = (u - 0.15) / 0.33;
        t = 0.5 - 0.5 * Math.cos(Math.PI * local);
      } else if (u < 0.68) {
        t = 1;
      } else {
        const local = (u - 0.68) / 0.32;
        t = 0.5 + 0.5 * Math.cos(Math.PI * local);
      }
      setPhaseT(t);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [animated, scene.cycleMs]);

  const currentPose = animated ? lerpPose(scene.start, scene.end, phaseT) : scene.end;
  const arrowMarkerId = `arr-${uid}`;
  const arrowStartMarkerId = `arrs-${uid}`;

  return (
    <svg
      viewBox="0 0 360 300"
      className={`block h-full w-full select-none ${className}`}
      role="img"
      aria-label={`Ilustrație exercițiu ${sceneId}`}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="46%" r="60%">
          <stop offset="0%" stopColor="#FDFBF4" />
          <stop offset="100%" stopColor="#F4ECD9" />
        </radialGradient>
        <marker
          id={arrowMarkerId}
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth={compact ? 5 : 6}
          markerHeight={compact ? 5 : 6}
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#C6583C" />
        </marker>
        <marker
          id={arrowStartMarkerId}
          viewBox="0 0 10 10"
          refX="3"
          refY="5"
          markerWidth={compact ? 5 : 6}
          markerHeight={compact ? 5 : 6}
          orient="auto"
        >
          <path d="M 9 1.5 L 1.5 5 L 9 8.5 z" fill="#C6583C" />
        </marker>
      </defs>

      {/* Warm Parchment Handbook Card Background (matches Wave 1 JPEGs!) */}
      <rect x="0" y="0" width="360" height="300" fill={`url(#bg-${uid})`} />

      {/* Ground Soft Shadow */}
      <ellipse cx="180" cy="264" rx="112" ry="8" fill="#DFD3BC" opacity="0.7" />

      {/* Home Equipment Props */}
      {renderBackgroundProps(scene.props)}

      {/* Ghosted Start Pose Reference */}
      {renderAthletePose(scene.start, scene.props, [], true)}

      {/* Solid Animated / Finish Pose */}
      {renderAthletePose(currentPose, scene.props, scene.highlights, false)}

      {/* Curved Terracotta Motion Arrows */}
      <g opacity={compact ? 0.9 : 0.95}>
        {scene.arrows.map((a, idx) => (
          <path
            key={idx}
            d={a.d}
            fill="none"
            stroke="#C6583C"
            strokeWidth={compact ? 3.2 : 2.8}
            strokeLinecap="round"
            markerEnd={`url(#${arrowMarkerId})`}
            markerStart={a.bidirectional ? `url(#${arrowStartMarkerId})` : undefined}
          />
        ))}
      </g>
    </svg>
  );
};
