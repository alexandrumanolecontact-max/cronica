/**
 * Cronica v10.4 — Articulated Anatomical Exercise Pose Library (44 Full Scenes)
 * Coordinate space: 360 × 300 (floor baseline y = 262).
 * Each scene pairs a `start` pose and `end` pose (smoothly animated & ghost-overlaid),
 * real home equipment props (bench 0°/30°/80°, yoga mat, folded mat, wall, doorframe,
 * low step, towel, Fitronic D6000 treadmill, dumbbells, EZ-bar), anatomical muscle
 * highlights, and curved terracotta motion arrows.
 */

export type Pt = [number, number];

export interface AthletePose {
  head: Pt;
  neck: Pt;
  lShoulder: Pt;
  rShoulder: Pt;
  lElbow: Pt;
  rElbow: Pt;
  lWrist: Pt;
  rWrist: Pt;
  pelvis: Pt;
  lHip: Pt;
  rHip: Pt;
  lKnee: Pt;
  rKnee: Pt;
  lAnkle: Pt;
  rAnkle: Pt;
  facing: 'right' | 'left' | 'front' | 'up' | 'down';
}

export type ExercisePropType =
  | 'mat'
  | 'folded_mat'
  | 'bench_flat'
  | 'bench_flat_left'
  | 'bench_flat_right'
  | 'bench_30'
  | 'bench_80_left'
  | 'wall_left'
  | 'wall_right'
  | 'wall_back'
  | 'doorframe'
  | 'step_low'
  | 'treadmill'
  | 'towel_knee'
  | 'clock_ring'
  | 'db_near'
  | 'db_far'
  | 'db_both'
  | 'db_2kg_both'
  | 'db_hip'
  | 'ezbar_hips';

export type MuscleHighlight =
  | 'glutes'
  | 'hamstrings'
  | 'quads'
  | 'vmo'
  | 'calves'
  | 'core'
  | 'upper_back'
  | 'chest'
  | 'shoulders'
  | 'hip_flexor'
  | 'neck'
  | 'outer_hip';

export interface MotionArrowSpec {
  d: string; // SVG path in 360x300 viewBox
  bidirectional?: boolean;
}

export type ExerciseSceneId =
  | 'single_leg_rdl'
  | 'hip_thrust'
  | 'single_leg_hip_thrust'
  | 'calf_raise'
  | 'static_split_squat'
  | 'bulgarian_split_squat'
  | 'reverse_lunge'
  | 'bench_step_up'
  | 'side_leg_raise'
  | 'suitcase_carry'
  | 'fitronic_cardio'
  | 'metabolic_complex'
  | 'dead_bug'
  | 'hollow_body_hold'
  | 'forearm_plank'
  | 'side_plank'
  | 'bird_dog'
  | 'cat_cow'
  | 'open_books'
  | 'prone_swimmers'
  | 'wall_angels'
  | 'wall_chin_tucks'
  | 'wall_posture_reset'
  | 'doorway_stretch'
  | 'bench_thoracic_ext'
  | 'prone_ytw'
  | 'glute_bridge'
  | 'reverse_table_top'
  | 'shoulder_ext_rot'
  | 'arm_circles'
  | 'wall_leg_swings'
  | 'knee_to_wall'
  | 'worlds_greatest_stretch'
  | 'childs_pose_reach'
  | 'thread_the_needle'
  | 'neck_trap_stretch'
  | 'diaphragmatic_breathing'
  | 'kneeling_hip_flexor'
  | 'figure4_glute_stretch'
  | 'seated_hamstring_stretch'
  | 'wall_calf_stretch'
  | 'hip_90_90'
  | 'supported_deep_squat'
  | 'tk_quad_slr'
  | 'tk_patrick_step'
  | 'tk_wall_sit_towel'
  | 'tk_sl_wall_sit'
  | 'tk_single_leg_balance'
  | 'tk_clock_reaches'
  | 'tk_lateral_lunge'
  | 'tk_drop_stick'
  | 'tk_split_step'
  | 'tk_skater_stick'
  | 'tk_decel_3step'
  | 'tk_shadow_tennis'
  | 'tk_hop_stick';

export interface ExerciseSceneDef {
  id: ExerciseSceneId;
  start: AthletePose;
  end: AthletePose;
  props: ExercisePropType[];
  highlights: MuscleHighlight[];
  arrows: MotionArrowSpec[];
  /** Custom animation duration in ms (default 2600) */
  cycleMs?: number;
}

/** Convenience helper to build clean side-view poses where L=far, R=near */
function pose(p: AthletePose): AthletePose {
  return p;
}

export const EXERCISE_SCENES: Record<ExerciseSceneId, ExerciseSceneDef> = {
  // =========================================================================
  // LOWER STRENGTH, UNILATERAL & CARDIO
  // =========================================================================
  single_leg_rdl: {
    id: 'single_leg_rdl',
    props: ['db_near'],
    highlights: ['hamstrings', 'glutes'],
    arrows: [{ d: 'M 218 175 L 218 225' }, { d: 'M 142 182 Q 112 162 88 148' }],
    start: pose({
      head: [184, 62], neck: [182, 82],
      lShoulder: [176, 92], rShoulder: [186, 92],
      lElbow: [172, 128], rElbow: [190, 128],
      lWrist: [174, 160], rWrist: [192, 162],
      pelvis: [178, 152], lHip: [174, 154], rHip: [182, 154],
      lKnee: [168, 206], rKnee: [186, 206],
      lAnkle: [158, 256], rAnkle: [186, 256],
      facing: 'right',
    }),
    end: pose({
      head: [248, 124], neck: [228, 132],
      lShoulder: [216, 134], rShoulder: [222, 138],
      lElbow: [214, 174], rElbow: [220, 178],
      lWrist: [214, 212], rWrist: [220, 218],
      pelvis: [162, 148], lHip: [158, 148], rHip: [166, 150],
      lKnee: [110, 142], rKnee: [174, 204],
      lAnkle: [62, 138], rAnkle: [178, 256],
      facing: 'right',
    }),
  },

  hip_thrust: {
    id: 'hip_thrust',
    props: ['bench_flat_left', 'ezbar_hips'],
    highlights: ['glutes', 'hamstrings'],
    arrows: [{ d: 'M 186 205 L 186 150' }],
    start: pose({
      head: [110, 146], neck: [126, 156],
      lShoulder: [130, 162], rShoulder: [134, 168],
      lElbow: [152, 190], rElbow: [156, 198],
      lWrist: [176, 210], rWrist: [180, 216],
      pelvis: [184, 224], lHip: [182, 222], rHip: [188, 226],
      lKnee: [232, 196], rKnee: [238, 202],
      lAnkle: [242, 256], rAnkle: [248, 256],
      facing: 'up',
    }),
    end: pose({
      head: [108, 144], neck: [126, 152],
      lShoulder: [130, 158], rShoulder: [136, 162],
      lElbow: [156, 166], rElbow: [162, 172],
      lWrist: [182, 168], rWrist: [186, 172],
      pelvis: [192, 172], lHip: [190, 170], rHip: [194, 174],
      lKnee: [242, 176], rKnee: [246, 180],
      lAnkle: [244, 256], rAnkle: [250, 256],
      facing: 'up',
    }),
  },

  single_leg_hip_thrust: {
    id: 'single_leg_hip_thrust',
    props: ['bench_flat_left', 'db_hip'],
    highlights: ['glutes', 'hamstrings'],
    arrows: [{ d: 'M 192 204 L 192 146' }],
    start: pose({
      head: [110, 146], neck: [126, 156],
      lShoulder: [130, 162], rShoulder: [134, 168],
      lElbow: [152, 190], rElbow: [156, 198],
      lWrist: [176, 210], rWrist: [180, 214],
      pelvis: [184, 224], lHip: [182, 222], rHip: [188, 226],
      lKnee: [222, 164], rKnee: [238, 202],
      lAnkle: [258, 154], rAnkle: [248, 256],
      facing: 'up',
    }),
    end: pose({
      head: [108, 144], neck: [126, 152],
      lShoulder: [130, 158], rShoulder: [136, 162],
      lElbow: [156, 166], rElbow: [162, 172],
      lWrist: [182, 166], rWrist: [188, 170],
      pelvis: [192, 170], lHip: [190, 168], rHip: [194, 172],
      lKnee: [226, 122], rKnee: [246, 178],
      lAnkle: [264, 114], rAnkle: [250, 256],
      facing: 'up',
    }),
  },

  calf_raise: {
    id: 'calf_raise',
    props: ['wall_left', 'step_low', 'db_near'],
    highlights: ['calves'],
    arrows: [{ d: 'M 218 238 L 218 186' }],
    start: pose({
      head: [172, 62], neck: [170, 82],
      lShoulder: [164, 92], rShoulder: [176, 94],
      lElbow: [132, 114], rElbow: [182, 130],
      lWrist: [96, 112], rWrist: [184, 166],
      pelvis: [170, 152], lHip: [166, 154], rHip: [174, 154],
      lKnee: [152, 204], rKnee: [176, 202],
      lAnkle: [138, 234], rAnkle: [174, 248],
      facing: 'left',
    }),
    end: pose({
      head: [172, 44], neck: [170, 64],
      lShoulder: [164, 74], rShoulder: [176, 76],
      lElbow: [132, 98], rElbow: [182, 112],
      lWrist: [96, 102], rWrist: [184, 148],
      pelvis: [170, 134], lHip: [166, 136], rHip: [174, 136],
      lKnee: [152, 186], rKnee: [176, 184],
      lAnkle: [138, 216], rAnkle: [178, 226],
      facing: 'left',
    }),
  },

  static_split_squat: {
    id: 'static_split_squat',
    props: ['mat', 'db_both'],
    highlights: ['quads', 'glutes', 'vmo'],
    arrows: [{ d: 'M 182 88 L 182 142', bidirectional: true }],
    start: pose({
      head: [186, 56], neck: [184, 76],
      lShoulder: [178, 86], rShoulder: [190, 88],
      lElbow: [174, 124], rElbow: [194, 126],
      lWrist: [174, 158], rWrist: [194, 160],
      pelvis: [182, 144], lHip: [176, 146], rHip: [188, 146],
      lKnee: [136, 198], rKnee: [222, 198],
      lAnkle: [108, 250], rAnkle: [232, 256],
      facing: 'right',
    }),
    end: pose({
      head: [188, 102], neck: [186, 122],
      lShoulder: [180, 132], rShoulder: [192, 134],
      lElbow: [178, 168], rElbow: [196, 170],
      lWrist: [178, 200], rWrist: [196, 202],
      pelvis: [184, 190], lHip: [178, 192], rHip: [190, 192],
      lKnee: [154, 244], rKnee: [242, 198],
      lAnkle: [104, 250], rAnkle: [238, 256],
      facing: 'right',
    }),
  },

  bulgarian_split_squat: {
    id: 'bulgarian_split_squat',
    props: ['bench_flat_left', 'db_near'],
    highlights: ['quads', 'glutes', 'vmo'],
    arrows: [{ d: 'M 218 86 L 218 142', bidirectional: true }],
    start: pose({
      head: [212, 56], neck: [208, 76],
      lShoulder: [202, 86], rShoulder: [214, 88],
      lElbow: [198, 124], rElbow: [218, 126],
      lWrist: [198, 158], rWrist: [218, 160],
      pelvis: [206, 144], lHip: [200, 146], rHip: [212, 146],
      lKnee: [158, 192], rKnee: [240, 198],
      lAnkle: [112, 184], rAnkle: [250, 256],
      facing: 'right',
    }),
    end: pose({
      head: [222, 102], neck: [216, 122],
      lShoulder: [208, 132], rShoulder: [220, 134],
      lElbow: [204, 168], rElbow: [224, 170],
      lWrist: [204, 202], rWrist: [224, 204],
      pelvis: [204, 190], lHip: [198, 192], rHip: [210, 192],
      lKnee: [164, 232], rKnee: [256, 198],
      lAnkle: [112, 184], rAnkle: [250, 256],
      facing: 'right',
    }),
  },

  reverse_lunge: {
    id: 'reverse_lunge',
    props: ['db_both'],
    highlights: ['quads', 'glutes'],
    arrows: [{ d: 'M 176 232 Q 140 236 108 242' }],
    start: pose({
      head: [212, 56], neck: [210, 76],
      lShoulder: [204, 86], rShoulder: [216, 88],
      lElbow: [202, 124], rElbow: [220, 126],
      lWrist: [202, 158], rWrist: [220, 160],
      pelvis: [210, 144], lHip: [206, 146], rHip: [214, 146],
      lKnee: [206, 200], rKnee: [216, 200],
      lAnkle: [206, 256], rAnkle: [216, 256],
      facing: 'right',
    }),
    end: pose({
      head: [198, 100], neck: [194, 120],
      lShoulder: [188, 130], rShoulder: [200, 132],
      lElbow: [186, 166], rElbow: [204, 168],
      lWrist: [186, 200], rWrist: [204, 202],
      pelvis: [188, 188], lHip: [182, 190], rHip: [194, 190],
      lKnee: [152, 244], rKnee: [244, 198],
      lAnkle: [102, 250], rAnkle: [240, 256],
      facing: 'right',
    }),
  },

  bench_step_up: {
    id: 'bench_step_up',
    props: ['bench_flat_right', 'db_both'],
    highlights: ['quads', 'glutes'],
    arrows: [{ d: 'M 174 170 Q 198 124 226 98' }],
    start: pose({
      head: [168, 72], neck: [164, 92],
      lShoulder: [158, 102], rShoulder: [170, 104],
      lElbow: [156, 138], rElbow: [174, 140],
      lWrist: [158, 172], rWrist: [178, 174],
      pelvis: [156, 158], lHip: [152, 160], rHip: [162, 160],
      lKnee: [142, 208], rKnee: [214, 160],
      lAnkle: [130, 256], rAnkle: [224, 194],
      facing: 'right',
    }),
    end: pose({
      head: [226, 36], neck: [224, 54],
      lShoulder: [218, 64], rShoulder: [230, 66],
      lElbow: [216, 100], rElbow: [234, 102],
      lWrist: [216, 132], rWrist: [234, 134],
      pelvis: [224, 118], lHip: [218, 120], rHip: [228, 120],
      lKnee: [196, 164], rKnee: [228, 158],
      lAnkle: [182, 206], rAnkle: [226, 194],
      facing: 'right',
    }),
  },

  side_leg_raise: {
    id: 'side_leg_raise',
    props: ['mat'],
    highlights: ['outer_hip', 'glutes'],
    arrows: [{ d: 'M 254 220 Q 262 178 242 146' }],
    start: pose({
      head: [88, 224], neck: [106, 228],
      lShoulder: [116, 232], rShoulder: [118, 220],
      lElbow: [78, 238], rElbow: [148, 236],
      lWrist: [96, 230], rWrist: [168, 252],
      pelvis: [178, 226], lHip: [178, 232], rHip: [178, 220],
      lKnee: [228, 240], rKnee: [228, 228],
      lAnkle: [282, 248], rAnkle: [282, 236],
      facing: 'front',
    }),
    end: pose({
      head: [88, 224], neck: [106, 228],
      lShoulder: [116, 232], rShoulder: [118, 220],
      lElbow: [78, 238], rElbow: [148, 236],
      lWrist: [96, 230], rWrist: [168, 252],
      pelvis: [178, 226], lHip: [178, 232], rHip: [178, 220],
      lKnee: [228, 240], rKnee: [224, 186],
      lAnkle: [282, 248], rAnkle: [268, 148],
      facing: 'front',
    }),
  },

  suitcase_carry: {
    id: 'suitcase_carry',
    props: ['db_near'],
    highlights: ['core', 'outer_hip'],
    arrows: [{ d: 'M 142 148 L 142 96' }, { d: 'M 164 212 L 164 176' }],
    start: pose({
      head: [180, 56], neck: [180, 76],
      lShoulder: [158, 88], rShoulder: [202, 88],
      lElbow: [148, 126], rElbow: [208, 126],
      lWrist: [144, 160], rWrist: [212, 164],
      pelvis: [180, 146], lHip: [168, 148], rHip: [192, 148],
      lKnee: [166, 202], rKnee: [194, 202],
      lAnkle: [166, 256], rAnkle: [194, 256],
      facing: 'front',
    }),
    end: pose({
      head: [180, 56], neck: [180, 76],
      lShoulder: [158, 88], rShoulder: [202, 88],
      lElbow: [146, 124], rElbow: [208, 126],
      lWrist: [142, 158], rWrist: [212, 164],
      pelvis: [180, 146], lHip: [168, 148], rHip: [192, 148],
      lKnee: [166, 174], rKnee: [194, 202],
      lAnkle: [166, 224], rAnkle: [194, 256],
      facing: 'front',
    }),
  },

  fitronic_cardio: {
    id: 'fitronic_cardio',
    props: ['treadmill'],
    highlights: ['calves', 'glutes', 'quads'],
    arrows: [{ d: 'M 102 222 L 182 196' }],
    cycleMs: 1400,
    start: pose({
      head: [184, 54], neck: [180, 74],
      lShoulder: [172, 84], rShoulder: [182, 86],
      lElbow: [192, 114], rElbow: [160, 118],
      lWrist: [216, 108], rWrist: [184, 134],
      pelvis: [172, 142], lHip: [168, 144], rHip: [176, 144],
      lKnee: [198, 184], rKnee: [152, 194],
      lAnkle: [212, 218], rAnkle: [122, 240],
      facing: 'right',
    }),
    end: pose({
      head: [184, 52], neck: [180, 72],
      lShoulder: [172, 82], rShoulder: [182, 84],
      lElbow: [158, 116], rElbow: [196, 114],
      lWrist: [180, 132], rWrist: [220, 106],
      pelvis: [172, 140], lHip: [168, 142], rHip: [176, 142],
      lKnee: [152, 192], rKnee: [200, 184],
      lAnkle: [124, 238], rAnkle: [214, 218],
      facing: 'right',
    }),
  },

  metabolic_complex: {
    id: 'metabolic_complex',
    props: ['db_both'],
    highlights: ['quads', 'shoulders', 'upper_back'],
    arrows: [{ d: 'M 226 190 Q 248 128 218 68' }],
    start: pose({
      head: [216, 102], neck: [200, 116],
      lShoulder: [192, 122], rShoulder: [200, 124],
      lElbow: [192, 162], rElbow: [202, 164],
      lWrist: [196, 198], rWrist: [206, 200],
      pelvis: [152, 152], lHip: [148, 154], rHip: [156, 154],
      lKnee: [168, 204], rKnee: [180, 204],
      lAnkle: [162, 256], rAnkle: [176, 256],
      facing: 'right',
    }),
    end: pose({
      head: [182, 68], neck: [180, 86],
      lShoulder: [172, 96], rShoulder: [186, 96],
      lElbow: [170, 62], rElbow: [192, 62],
      lWrist: [172, 30], rWrist: [194, 30],
      pelvis: [178, 152], lHip: [172, 154], rHip: [184, 154],
      lKnee: [176, 204], rKnee: [186, 204],
      lAnkle: [174, 256], rAnkle: [186, 256],
      facing: 'right',
    }),
  },

  // =========================================================================
  // CORE & SPINE STABILITY
  // =========================================================================
  dead_bug: {
    id: 'dead_bug',
    props: ['mat'],
    highlights: ['core'],
    arrows: [{ d: 'M 140 162 Q 108 166 76 196' }, { d: 'M 244 176 Q 278 184 304 220' }],
    start: pose({
      head: [96, 236], neck: [114, 240],
      lShoulder: [126, 240], rShoulder: [130, 244],
      lElbow: [130, 198], rElbow: [136, 198],
      lWrist: [132, 162], rWrist: [138, 162],
      pelvis: [192, 246], lHip: [190, 242], rHip: [196, 246],
      lKnee: [196, 194], rKnee: [204, 196],
      lAnkle: [242, 194], rAnkle: [250, 196],
      facing: 'up',
    }),
    end: pose({
      head: [96, 236], neck: [114, 240],
      lShoulder: [126, 240], rShoulder: [130, 244],
      lElbow: [130, 198], rElbow: [94, 224],
      lWrist: [132, 162], rWrist: [60, 214],
      pelvis: [192, 246], lHip: [190, 242], rHip: [196, 246],
      lKnee: [246, 234], rKnee: [204, 196],
      lAnkle: [298, 232], rAnkle: [250, 196],
      facing: 'up',
    }),
  },

  hollow_body_hold: {
    id: 'hollow_body_hold',
    props: ['mat'],
    highlights: ['core'],
    arrows: [{ d: 'M 74 202 Q 92 178 118 176' }, { d: 'M 294 218 Q 278 192 256 188' }],
    start: pose({
      head: [98, 238], neck: [114, 242],
      lShoulder: [128, 244], rShoulder: [132, 246],
      lElbow: [96, 244], rElbow: [98, 248],
      lWrist: [64, 244], rWrist: [66, 248],
      pelvis: [196, 248], lHip: [194, 246], rHip: [198, 248],
      lKnee: [244, 248], rKnee: [248, 250],
      lAnkle: [296, 248], rAnkle: [300, 250],
      facing: 'up',
    }),
    end: pose({
      head: [106, 216], neck: [122, 224],
      lShoulder: [134, 232], rShoulder: [138, 234],
      lElbow: [100, 206], rElbow: [104, 210],
      lWrist: [70, 186], rWrist: [74, 190],
      pelvis: [196, 246], lHip: [194, 244], rHip: [198, 246],
      lKnee: [246, 232], rKnee: [250, 234],
      lAnkle: [296, 214], rAnkle: [300, 216],
      facing: 'up',
    }),
  },

  forearm_plank: {
    id: 'forearm_plank',
    props: ['mat'],
    highlights: ['core', 'glutes', 'shoulders'],
    arrows: [{ d: 'M 152 166 L 214 166', bidirectional: true }],
    start: pose({
      head: [272, 182], neck: [254, 188],
      lShoulder: [240, 192], rShoulder: [244, 196],
      lElbow: [236, 244], rElbow: [242, 248],
      lWrist: [272, 246], rWrist: [278, 250],
      pelvis: [176, 204], lHip: [174, 202], rHip: [178, 206],
      lKnee: [124, 224], rKnee: [128, 228],
      lAnkle: [76, 248], rAnkle: [80, 252],
      facing: 'down',
    }),
    end: pose({
      head: [272, 178], neck: [254, 184],
      lShoulder: [240, 188], rShoulder: [244, 192],
      lElbow: [236, 244], rElbow: [242, 248],
      lWrist: [272, 246], rWrist: [278, 250],
      pelvis: [176, 198], lHip: [174, 196], rHip: [178, 200],
      lKnee: [124, 220], rKnee: [128, 224],
      lAnkle: [76, 248], rAnkle: [80, 252],
      facing: 'down',
    }),
  },

  side_plank: {
    id: 'side_plank',
    props: ['mat'],
    highlights: ['core', 'outer_hip'],
    arrows: [{ d: 'M 186 226 L 186 172' }],
    start: pose({
      head: [108, 170], neck: [122, 182],
      lShoulder: [130, 192], rShoulder: [138, 178],
      lElbow: [118, 246], rElbow: [152, 152],
      lWrist: [154, 248], rWrist: [164, 120],
      pelvis: [190, 222], lHip: [190, 226], rHip: [194, 214],
      lKnee: [242, 236], rKnee: [244, 228],
      lAnkle: [292, 250], rAnkle: [294, 244],
      facing: 'front',
    }),
    end: pose({
      head: [104, 148], neck: [120, 162],
      lShoulder: [128, 174], rShoulder: [140, 158],
      lElbow: [118, 246], rElbow: [144, 120],
      lWrist: [154, 248], rWrist: [146, 82],
      pelvis: [194, 192], lHip: [192, 198], rHip: [198, 184],
      lKnee: [244, 218], rKnee: [248, 210],
      lAnkle: [292, 250], rAnkle: [294, 244],
      facing: 'front',
    }),
  },

  bird_dog: {
    id: 'bird_dog',
    props: ['folded_mat'],
    highlights: ['core', 'glutes', 'upper_back'],
    arrows: [{ d: 'M 256 154 L 304 154' }, { d: 'M 106 164 L 56 164' }],
    start: pose({
      head: [244, 146], neck: [226, 156],
      lShoulder: [212, 160], rShoulder: [218, 164],
      lElbow: [212, 204], rElbow: [218, 208],
      lWrist: [212, 248], rWrist: [218, 250],
      pelvis: [150, 166], lHip: [146, 166], rHip: [154, 168],
      lKnee: [146, 246], rKnee: [154, 248],
      lAnkle: [100, 250], rAnkle: [106, 252],
      facing: 'right',
    }),
    end: pose({
      head: [244, 146], neck: [226, 156],
      lShoulder: [212, 160], rShoulder: [218, 164],
      lElbow: [212, 204], rElbow: [256, 158],
      lWrist: [212, 248], rWrist: [296, 154],
      pelvis: [150, 166], lHip: [146, 166], rHip: [154, 168],
      lKnee: [102, 166], rKnee: [154, 248],
      lAnkle: [54, 168], rAnkle: [106, 252],
      facing: 'right',
    }),
  },

  // =========================================================================
  // POSTURE & SPINE STRAIGHTENING (4 PHASES)
  // =========================================================================
  cat_cow: {
    id: 'cat_cow',
    props: ['folded_mat'],
    highlights: ['upper_back', 'core'],
    arrows: [{ d: 'M 184 128 L 184 166', bidirectional: true }],
    start: pose({
      head: [246, 174], neck: [224, 156],
      lShoulder: [210, 152], rShoulder: [216, 156],
      lElbow: [212, 200], rElbow: [218, 204],
      lWrist: [214, 248], rWrist: [220, 250],
      pelvis: [148, 164], lHip: [144, 164], rHip: [152, 166],
      lKnee: [144, 246], rKnee: [152, 248],
      lAnkle: [98, 250], rAnkle: [104, 252],
      facing: 'down',
    }),
    end: pose({
      head: [250, 134], neck: [228, 154],
      lShoulder: [212, 164], rShoulder: [218, 168],
      lElbow: [212, 206], rElbow: [218, 210],
      lWrist: [214, 248], rWrist: [220, 250],
      pelvis: [148, 162], lHip: [144, 162], rHip: [152, 164],
      lKnee: [144, 246], rKnee: [152, 248],
      lAnkle: [98, 250], rAnkle: [104, 252],
      facing: 'right',
    }),
  },

  open_books: {
    id: 'open_books',
    props: ['mat'],
    highlights: ['upper_back', 'chest'],
    arrows: [{ d: 'M 206 184 Q 158 118 86 186' }],
    start: pose({
      head: [150, 224], neck: [154, 236],
      lShoulder: [156, 238], rShoulder: [162, 222],
      lElbow: [194, 234], rElbow: [196, 222],
      lWrist: [228, 230], rWrist: [230, 222],
      pelvis: [176, 244], lHip: [174, 244], rHip: [182, 234],
      lKnee: [230, 242], rKnee: [232, 232],
      lAnkle: [216, 256], rAnkle: [218, 248],
      facing: 'right',
    }),
    end: pose({
      head: [146, 224], neck: [154, 236],
      lShoulder: [158, 238], rShoulder: [146, 226],
      lElbow: [194, 234], rElbow: [110, 222],
      lWrist: [228, 230], rWrist: [74, 226],
      pelvis: [176, 244], lHip: [174, 244], rHip: [182, 234],
      lKnee: [230, 242], rKnee: [232, 232],
      lAnkle: [216, 256], rAnkle: [218, 248],
      facing: 'left',
    }),
  },

  prone_swimmers: {
    id: 'prone_swimmers',
    props: ['mat'],
    highlights: ['upper_back', 'shoulders'],
    arrows: [{ d: 'M 284 198 Q 230 176 178 214', bidirectional: true }],
    start: pose({
      head: [256, 220], neck: [238, 228],
      lShoulder: [224, 228], rShoulder: [224, 236],
      lElbow: [256, 214], rElbow: [258, 224],
      lWrist: [288, 206], rWrist: [290, 218],
      pelvis: [164, 242], lHip: [162, 238], rHip: [166, 244],
      lKnee: [112, 246], rKnee: [116, 250],
      lAnkle: [62, 248], rAnkle: [66, 252],
      facing: 'down',
    }),
    end: pose({
      head: [256, 218], neck: [238, 226],
      lShoulder: [224, 226], rShoulder: [224, 234],
      lElbow: [196, 214], rElbow: [198, 222],
      lWrist: [166, 222], rWrist: [168, 228],
      pelvis: [164, 242], lHip: [162, 238], rHip: [166, 244],
      lKnee: [112, 246], rKnee: [116, 250],
      lAnkle: [62, 248], rAnkle: [66, 252],
      facing: 'down',
    }),
  },

  wall_angels: {
    id: 'wall_angels',
    props: ['wall_back'],
    highlights: ['upper_back', 'shoulders'],
    arrows: [{ d: 'M 118 118 L 118 52', bidirectional: true }, { d: 'M 242 118 L 242 52', bidirectional: true }],
    start: pose({
      head: [180, 66], neck: [180, 86],
      lShoulder: [158, 96], rShoulder: [202, 96],
      lElbow: [132, 114], rElbow: [228, 114],
      lWrist: [128, 76], rWrist: [232, 76],
      pelvis: [180, 156], lHip: [168, 158], rHip: [192, 158],
      lKnee: [166, 206], rKnee: [194, 206],
      lAnkle: [166, 256], rAnkle: [194, 256],
      facing: 'front',
    }),
    end: pose({
      head: [180, 66], neck: [180, 86],
      lShoulder: [158, 96], rShoulder: [202, 96],
      lElbow: [140, 68], rElbow: [220, 68],
      lWrist: [150, 34], rWrist: [210, 34],
      pelvis: [180, 156], lHip: [168, 158], rHip: [192, 158],
      lKnee: [166, 206], rKnee: [194, 206],
      lAnkle: [166, 256], rAnkle: [194, 256],
      facing: 'front',
    }),
  },

  wall_chin_tucks: {
    id: 'wall_chin_tucks',
    props: ['wall_left'],
    highlights: ['neck', 'upper_back'],
    arrows: [{ d: 'M 154 64 L 116 64' }],
    start: pose({
      head: [128, 64], neck: [116, 84],
      lShoulder: [104, 94], rShoulder: [110, 94],
      lElbow: [106, 132], rElbow: [114, 132],
      lWrist: [108, 166], rWrist: [116, 166],
      pelvis: [106, 154], lHip: [102, 156], rHip: [110, 156],
      lKnee: [110, 206], rKnee: [116, 206],
      lAnkle: [118, 256], rAnkle: [124, 256],
      facing: 'right',
    }),
    end: pose({
      head: [106, 60], neck: [106, 82],
      lShoulder: [104, 94], rShoulder: [110, 94],
      lElbow: [106, 132], rElbow: [114, 132],
      lWrist: [108, 166], rWrist: [116, 166],
      pelvis: [106, 154], lHip: [102, 156], rHip: [110, 156],
      lKnee: [110, 206], rKnee: [116, 206],
      lAnkle: [118, 256], rAnkle: [124, 256],
      facing: 'right',
    }),
  },

  wall_posture_reset: {
    id: 'wall_posture_reset',
    props: ['wall_left'],
    highlights: ['upper_back', 'neck', 'core'],
    arrows: [{ d: 'M 156 176 L 156 74' }],
    start: pose({
      head: [108, 62], neck: [106, 82],
      lShoulder: [104, 94], rShoulder: [110, 94],
      lElbow: [104, 132], rElbow: [112, 132],
      lWrist: [106, 166], rWrist: [116, 166],
      pelvis: [106, 154], lHip: [102, 156], rHip: [110, 156],
      lKnee: [108, 206], rKnee: [114, 206],
      lAnkle: [112, 256], rAnkle: [118, 256],
      facing: 'right',
    }),
    end: pose({
      head: [106, 56], neck: [105, 78],
      lShoulder: [104, 90], rShoulder: [110, 90],
      lElbow: [104, 130], rElbow: [112, 130],
      lWrist: [108, 164], rWrist: [118, 164],
      pelvis: [105, 152], lHip: [102, 154], rHip: [110, 154],
      lKnee: [108, 206], rKnee: [114, 206],
      lAnkle: [112, 256], rAnkle: [118, 256],
      facing: 'right',
    }),
  },

  doorway_stretch: {
    id: 'doorway_stretch',
    props: ['doorframe'],
    highlights: ['chest', 'shoulders'],
    arrows: [{ d: 'M 156 126 L 210 126' }],
    start: pose({
      head: [176, 62], neck: [174, 82],
      lShoulder: [166, 92], rShoulder: [178, 94],
      lElbow: [168, 108], rElbow: [182, 110],
      lWrist: [172, 74], rWrist: [186, 76],
      pelvis: [168, 152], lHip: [164, 154], rHip: [172, 154],
      lKnee: [152, 204], rKnee: [186, 204],
      lAnkle: [138, 256], rAnkle: [196, 256],
      facing: 'right',
    }),
    end: pose({
      head: [204, 62], neck: [198, 82],
      lShoulder: [188, 92], rShoulder: [198, 94],
      lElbow: [166, 106], rElbow: [176, 108],
      lWrist: [170, 70], rWrist: [180, 72],
      pelvis: [188, 154], lHip: [182, 156], rHip: [192, 156],
      lKnee: [160, 206], rKnee: [212, 204],
      lAnkle: [138, 256], rAnkle: [216, 256],
      facing: 'right',
    }),
  },

  bench_thoracic_ext: {
    id: 'bench_thoracic_ext',
    props: ['folded_mat', 'bench_flat_right'],
    highlights: ['upper_back', 'shoulders'],
    arrows: [{ d: 'M 184 156 L 184 206' }],
    start: pose({
      head: [198, 148], neck: [184, 162],
      lShoulder: [176, 166], rShoulder: [182, 170],
      lElbow: [214, 184], rElbow: [220, 188],
      lWrist: [226, 152], rWrist: [232, 156],
      pelvis: [122, 180], lHip: [118, 180], rHip: [126, 182],
      lKnee: [128, 246], rKnee: [136, 248],
      lAnkle: [82, 250], rAnkle: [90, 252],
      facing: 'down',
    }),
    end: pose({
      head: [196, 186], neck: [182, 194],
      lShoulder: [176, 198], rShoulder: [182, 202],
      lElbow: [216, 184], rElbow: [222, 188],
      lWrist: [218, 148], rWrist: [224, 152],
      pelvis: [116, 186], lHip: [112, 186], rHip: [120, 188],
      lKnee: [128, 246], rKnee: [136, 248],
      lAnkle: [82, 250], rAnkle: [90, 252],
      facing: 'down',
    }),
  },

  prone_ytw: {
    id: 'prone_ytw',
    props: ['bench_30', 'db_2kg_both'],
    highlights: ['upper_back', 'shoulders'],
    arrows: [{ d: 'M 250 162 Q 266 122 252 94' }],
    start: pose({
      head: [222, 92], neck: [208, 108],
      lShoulder: [198, 114], rShoulder: [206, 122],
      lElbow: [204, 152], rElbow: [214, 160],
      lWrist: [208, 186], rWrist: [220, 194],
      pelvis: [152, 174], lHip: [148, 174], rHip: [156, 178],
      lKnee: [116, 214], rKnee: [124, 218],
      lAnkle: [82, 254], rAnkle: [92, 256],
      facing: 'down',
    }),
    end: pose({
      head: [222, 90], neck: [208, 106],
      lShoulder: [198, 114], rShoulder: [206, 122],
      lElbow: [232, 102], rElbow: [242, 114],
      lWrist: [264, 92], rWrist: [274, 108],
      pelvis: [152, 174], lHip: [148, 174], rHip: [156, 178],
      lKnee: [116, 214], rKnee: [124, 218],
      lAnkle: [82, 254], rAnkle: [92, 256],
      facing: 'down',
    }),
  },

  glute_bridge: {
    id: 'glute_bridge',
    props: ['mat'],
    highlights: ['glutes', 'hamstrings'],
    arrows: [{ d: 'M 186 226 L 186 172' }],
    start: pose({
      head: [88, 238], neck: [106, 242],
      lShoulder: [118, 244], rShoulder: [122, 246],
      lElbow: [152, 246], rElbow: [156, 248],
      lWrist: [188, 248], rWrist: [192, 250],
      pelvis: [186, 246], lHip: [184, 244], rHip: [188, 246],
      lKnee: [228, 198], rKnee: [234, 202],
      lAnkle: [256, 252], rAnkle: [262, 254],
      facing: 'up',
    }),
    end: pose({
      head: [88, 238], neck: [106, 240],
      lShoulder: [118, 242], rShoulder: [122, 244],
      lElbow: [154, 246], rElbow: [158, 248],
      lWrist: [192, 248], rWrist: [196, 250],
      pelvis: [186, 198], lHip: [184, 196], rHip: [188, 198],
      lKnee: [238, 182], rKnee: [244, 186],
      lAnkle: [256, 252], rAnkle: [262, 254],
      facing: 'up',
    }),
  },

  reverse_table_top: {
    id: 'reverse_table_top',
    props: ['mat'],
    highlights: ['shoulders', 'chest', 'glutes'],
    arrows: [{ d: 'M 184 220 L 184 156' }],
    start: pose({
      head: [116, 166], neck: [122, 184],
      lShoulder: [124, 194], rShoulder: [130, 198],
      lElbow: [112, 222], rElbow: [118, 226],
      lWrist: [106, 250], rWrist: [114, 252],
      pelvis: [178, 240], lHip: [176, 238], rHip: [182, 242],
      lKnee: [226, 200], rKnee: [232, 204],
      lAnkle: [248, 252], rAnkle: [254, 254],
      facing: 'up',
    }),
    end: pose({
      head: [106, 152], neck: [122, 164],
      lShoulder: [130, 172], rShoulder: [136, 176],
      lElbow: [122, 212], rElbow: [128, 216],
      lWrist: [116, 250], rWrist: [124, 252],
      pelvis: [194, 174], lHip: [192, 172], rHip: [196, 176],
      lKnee: [244, 178], rKnee: [250, 182],
      lAnkle: [250, 252], rAnkle: [256, 254],
      facing: 'up',
    }),
  },

  // =========================================================================
  // WARMUP & ELASTICITY / COOLDOWN STRETCHES
  // =========================================================================
  shoulder_ext_rot: {
    id: 'shoulder_ext_rot',
    props: ['db_2kg_both'],
    highlights: ['shoulders', 'upper_back'],
    arrows: [{ d: 'M 148 134 Q 124 126 112 118' }, { d: 'M 212 134 Q 236 126 248 118' }],
    start: pose({
      head: [180, 58], neck: [180, 78],
      lShoulder: [158, 88], rShoulder: [202, 88],
      lElbow: [152, 128], rElbow: [208, 128],
      lWrist: [172, 128], rWrist: [188, 128],
      pelvis: [180, 148], lHip: [168, 150], rHip: [192, 150],
      lKnee: [168, 202], rKnee: [192, 202],
      lAnkle: [168, 256], rAnkle: [192, 256],
      facing: 'front',
    }),
    end: pose({
      head: [180, 58], neck: [180, 78],
      lShoulder: [158, 88], rShoulder: [202, 88],
      lElbow: [152, 128], rElbow: [208, 128],
      lWrist: [118, 122], rWrist: [242, 122],
      pelvis: [180, 148], lHip: [168, 150], rHip: [192, 150],
      lKnee: [168, 202], rKnee: [192, 202],
      lAnkle: [168, 256], rAnkle: [192, 256],
      facing: 'front',
    }),
  },

  arm_circles: {
    id: 'arm_circles',
    props: [],
    highlights: ['shoulders'],
    arrows: [{ d: 'M 102 68 A 28 28 0 1 1 100 116' }, { d: 'M 258 68 A 28 28 0 1 0 260 116' }],
    start: pose({
      head: [180, 62], neck: [180, 82],
      lShoulder: [158, 92], rShoulder: [202, 92],
      lElbow: [126, 98], rElbow: [234, 98],
      lWrist: [96, 104], rWrist: [264, 104],
      pelvis: [180, 150], lHip: [168, 152], rHip: [192, 152],
      lKnee: [168, 204], rKnee: [192, 204],
      lAnkle: [168, 256], rAnkle: [192, 256],
      facing: 'front',
    }),
    end: pose({
      head: [180, 62], neck: [180, 82],
      lShoulder: [158, 92], rShoulder: [202, 92],
      lElbow: [130, 74], rElbow: [230, 74],
      lWrist: [104, 62], rWrist: [256, 62],
      pelvis: [180, 150], lHip: [168, 152], rHip: [192, 152],
      lKnee: [168, 204], rKnee: [192, 204],
      lAnkle: [168, 256], rAnkle: [192, 256],
      facing: 'front',
    }),
  },

  wall_leg_swings: {
    id: 'wall_leg_swings',
    props: ['wall_left'],
    highlights: ['hip_flexor', 'hamstrings'],
    arrows: [{ d: 'M 122 232 Q 186 254 256 196', bidirectional: true }],
    cycleMs: 1800,
    start: pose({
      head: [176, 58], neck: [174, 78],
      lShoulder: [166, 88], rShoulder: [178, 90],
      lElbow: [132, 104], rElbow: [186, 126],
      lWrist: [96, 100], rWrist: [192, 158],
      pelvis: [174, 148], lHip: [170, 150], rHip: [178, 150],
      lKnee: [172, 202], rKnee: [148, 196],
      lAnkle: [172, 256], rAnkle: [118, 232],
      facing: 'right',
    }),
    end: pose({
      head: [176, 58], neck: [174, 78],
      lShoulder: [166, 88], rShoulder: [178, 90],
      lElbow: [132, 104], rElbow: [174, 126],
      lWrist: [96, 100], rWrist: [170, 158],
      pelvis: [174, 148], lHip: [170, 150], rHip: [178, 150],
      lKnee: [172, 202], rKnee: [220, 178],
      lAnkle: [172, 256], rAnkle: [260, 184],
      facing: 'right',
    }),
  },

  knee_to_wall: {
    id: 'knee_to_wall',
    props: ['wall_right', 'folded_mat'],
    highlights: ['calves'],
    arrows: [{ d: 'M 206 184 L 254 184' }],
    start: pose({
      head: [178, 98], neck: [178, 118],
      lShoulder: [172, 128], rShoulder: [182, 130],
      lElbow: [210, 134], rElbow: [216, 138],
      lWrist: [264, 126], rWrist: [264, 132],
      pelvis: [168, 188], lHip: [164, 188], rHip: [174, 190],
      lKnee: [152, 248], rKnee: [216, 194],
      lAnkle: [106, 252], rAnkle: [224, 256],
      facing: 'right',
    }),
    end: pose({
      head: [204, 100], neck: [200, 120],
      lShoulder: [192, 130], rShoulder: [202, 132],
      lElbow: [228, 136], rElbow: [232, 140],
      lWrist: [264, 128], rWrist: [264, 134],
      pelvis: [188, 194], lHip: [184, 194], rHip: [194, 196],
      lKnee: [152, 248], rKnee: [256, 200],
      lAnkle: [106, 252], rAnkle: [224, 256],
      facing: 'right',
    }),
  },

  worlds_greatest_stretch: {
    id: 'worlds_greatest_stretch',
    props: ['mat'],
    highlights: ['hip_flexor', 'upper_back', 'hamstrings'],
    arrows: [{ d: 'M 232 214 Q 258 150 226 98' }],
    start: pose({
      head: [248, 160], neck: [230, 170],
      lShoulder: [216, 176], rShoulder: [222, 182],
      lElbow: [212, 214], rElbow: [226, 216],
      lWrist: [208, 250], rWrist: [230, 250],
      pelvis: [166, 194], lHip: [162, 194], rHip: [170, 196],
      lKnee: [118, 224], rKnee: [228, 194],
      lAnkle: [76, 250], rAnkle: [244, 254],
      facing: 'right',
    }),
    end: pose({
      head: [238, 152], neck: [224, 166],
      lShoulder: [214, 176], rShoulder: [216, 162],
      lElbow: [210, 214], rElbow: [218, 124],
      lWrist: [208, 250], rWrist: [220, 86],
      pelvis: [166, 194], lHip: [162, 194], rHip: [170, 196],
      lKnee: [118, 224], rKnee: [228, 194],
      lAnkle: [76, 250], rAnkle: [244, 254],
      facing: 'front',
    }),
  },

  childs_pose_reach: {
    id: 'childs_pose_reach',
    props: ['folded_mat'],
    highlights: ['upper_back', 'shoulders'],
    arrows: [{ d: 'M 232 222 L 296 222' }],
    start: pose({
      head: [198, 206], neck: [182, 208],
      lShoulder: [174, 210], rShoulder: [180, 214],
      lElbow: [210, 232], rElbow: [216, 236],
      lWrist: [242, 246], rWrist: [248, 248],
      pelvis: [114, 218], lHip: [110, 218], rHip: [118, 220],
      lKnee: [148, 248], rKnee: [154, 250],
      lAnkle: [96, 252], rAnkle: [102, 254],
      facing: 'down',
    }),
    end: pose({
      head: [206, 228], neck: [188, 224],
      lShoulder: [178, 226], rShoulder: [184, 228],
      lElbow: [228, 238], rElbow: [234, 240],
      lWrist: [282, 248], rWrist: [288, 250],
      pelvis: [108, 222], lHip: [104, 222], rHip: [112, 224],
      lKnee: [148, 248], rKnee: [154, 250],
      lAnkle: [96, 252], rAnkle: [102, 254],
      facing: 'down',
    }),
  },

  thread_the_needle: {
    id: 'thread_the_needle',
    props: ['folded_mat'],
    highlights: ['upper_back', 'shoulders'],
    arrows: [{ d: 'M 226 178 Q 204 218 164 242' }],
    start: pose({
      head: [242, 148], neck: [224, 158],
      lShoulder: [210, 162], rShoulder: [216, 166],
      lElbow: [210, 204], rElbow: [224, 204],
      lWrist: [210, 248], rWrist: [226, 248],
      pelvis: [148, 166], lHip: [144, 166], rHip: [152, 168],
      lKnee: [144, 246], rKnee: [152, 248],
      lAnkle: [96, 250], rAnkle: [102, 252],
      facing: 'right',
    }),
    end: pose({
      head: [224, 228], neck: [208, 218],
      lShoulder: [204, 204], rShoulder: [202, 232],
      lElbow: [234, 216], rElbow: [176, 240],
      lWrist: [256, 246], rWrist: [144, 246],
      pelvis: [142, 174], lHip: [138, 174], rHip: [146, 176],
      lKnee: [144, 246], rKnee: [152, 248],
      lAnkle: [96, 250], rAnkle: [102, 252],
      facing: 'front',
    }),
  },

  neck_trap_stretch: {
    id: 'neck_trap_stretch',
    props: ['bench_flat'],
    highlights: ['neck', 'shoulders'],
    arrows: [{ d: 'M 164 56 Q 198 44 214 78' }],
    start: pose({
      head: [180, 74], neck: [180, 94],
      lShoulder: [156, 106], rShoulder: [204, 106],
      lElbow: [146, 146], rElbow: [214, 146],
      lWrist: [144, 182], rWrist: [216, 182],
      pelvis: [180, 172], lHip: [166, 174], rHip: [194, 174],
      lKnee: [156, 210], rKnee: [204, 210],
      lAnkle: [156, 256], rAnkle: [204, 256],
      facing: 'front',
    }),
    end: pose({
      head: [194, 78], neck: [182, 94],
      lShoulder: [154, 112], rShoulder: [204, 104],
      lElbow: [144, 152], rElbow: [228, 88],
      lWrist: [142, 190], rWrist: [198, 66],
      pelvis: [180, 172], lHip: [166, 174], rHip: [194, 174],
      lKnee: [156, 210], rKnee: [204, 210],
      lAnkle: [156, 256], rAnkle: [204, 256],
      facing: 'front',
    }),
  },

  diaphragmatic_breathing: {
    id: 'diaphragmatic_breathing',
    props: ['mat'],
    highlights: ['core'],
    arrows: [{ d: 'M 162 216 L 162 182', bidirectional: true }],
    cycleMs: 4000,
    start: pose({
      head: [86, 236], neck: [104, 240],
      lShoulder: [116, 242], rShoulder: [120, 244],
      lElbow: [132, 236], rElbow: [148, 244],
      lWrist: [146, 224], rWrist: [172, 226],
      pelvis: [192, 246], lHip: [190, 244], rHip: [194, 246],
      lKnee: [236, 196], rKnee: [242, 200],
      lAnkle: [266, 252], rAnkle: [272, 254],
      facing: 'up',
    }),
    end: pose({
      head: [86, 236], neck: [104, 240],
      lShoulder: [116, 242], rShoulder: [120, 244],
      lElbow: [132, 232], rElbow: [150, 238],
      lWrist: [146, 218], rWrist: [172, 216],
      pelvis: [192, 246], lHip: [190, 244], rHip: [194, 246],
      lKnee: [236, 196], rKnee: [242, 200],
      lAnkle: [266, 252], rAnkle: [272, 254],
      facing: 'up',
    }),
  },

  kneeling_hip_flexor: {
    id: 'kneeling_hip_flexor',
    props: ['folded_mat'],
    highlights: ['hip_flexor', 'quads'],
    arrows: [{ d: 'M 156 178 L 204 178' }],
    start: pose({
      head: [170, 96], neck: [168, 116],
      lShoulder: [162, 126], rShoulder: [172, 128],
      lElbow: [166, 162], rElbow: [176, 164],
      lWrist: [170, 184], rWrist: [182, 186],
      pelvis: [168, 186], lHip: [164, 186], rHip: [172, 188],
      lKnee: [160, 246], rKnee: [220, 196],
      lAnkle: [108, 250], rAnkle: [222, 256],
      facing: 'right',
    }),
    end: pose({
      head: [196, 100], neck: [194, 120],
      lShoulder: [188, 130], rShoulder: [198, 132],
      lElbow: [192, 166], rElbow: [204, 168],
      lWrist: [198, 190], rWrist: [212, 192],
      pelvis: [196, 192], lHip: [190, 194], rHip: [200, 194],
      lKnee: [160, 246], rKnee: [242, 196],
      lAnkle: [108, 250], rAnkle: [232, 256],
      facing: 'right',
    }),
  },

  figure4_glute_stretch: {
    id: 'figure4_glute_stretch',
    props: ['mat'],
    highlights: ['glutes', 'outer_hip'],
    arrows: [{ d: 'M 228 190 L 182 178' }],
    start: pose({
      head: [86, 238], neck: [104, 242],
      lShoulder: [116, 244], rShoulder: [120, 246],
      lElbow: [152, 232], rElbow: [156, 236],
      lWrist: [192, 218], rWrist: [196, 222],
      pelvis: [190, 246], lHip: [188, 244], rHip: [194, 246],
      lKnee: [234, 196], rKnee: [222, 212],
      lAnkle: [256, 244], rAnkle: [232, 200],
      facing: 'up',
    }),
    end: pose({
      head: [86, 238], neck: [104, 242],
      lShoulder: [116, 244], rShoulder: [120, 246],
      lElbow: [148, 220], rElbow: [152, 224],
      lWrist: [188, 196], rWrist: [192, 200],
      pelvis: [186, 244], lHip: [184, 242], rHip: [190, 244],
      lKnee: [208, 178], rKnee: [202, 198],
      lAnkle: [244, 194], rAnkle: [210, 182],
      facing: 'up',
    }),
  },

  seated_hamstring_stretch: {
    id: 'seated_hamstring_stretch',
    props: ['mat'],
    highlights: ['hamstrings'],
    arrows: [{ d: 'M 178 140 Q 214 150 238 178' }],
    start: pose({
      head: [136, 134], neck: [134, 154],
      lShoulder: [130, 164], rShoulder: [138, 166],
      lElbow: [154, 194], rElbow: [162, 196],
      lWrist: [184, 214], rWrist: [192, 216],
      pelvis: [136, 236], lHip: [132, 236], rHip: [140, 238],
      lKnee: [176, 246], rKnee: [196, 244],
      lAnkle: [168, 254], rAnkle: [256, 246],
      facing: 'right',
    }),
    end: pose({
      head: [178, 158], neck: [166, 176],
      lShoulder: [158, 184], rShoulder: [166, 186],
      lElbow: [196, 204], rElbow: [204, 206],
      lWrist: [232, 224], rWrist: [238, 226],
      pelvis: [136, 236], lHip: [132, 236], rHip: [140, 238],
      lKnee: [176, 246], rKnee: [196, 244],
      lAnkle: [168, 254], rAnkle: [256, 246],
      facing: 'right',
    }),
  },

  wall_calf_stretch: {
    id: 'wall_calf_stretch',
    props: ['wall_right'],
    highlights: ['calves'],
    arrows: [{ d: 'M 184 128 L 236 128' }],
    start: pose({
      head: [188, 68], neck: [182, 86],
      lShoulder: [176, 96], rShoulder: [186, 98],
      lElbow: [218, 100], rElbow: [224, 104],
      lWrist: [264, 98], rWrist: [264, 102],
      pelvis: [168, 152], lHip: [164, 154], rHip: [172, 154],
      lKnee: [134, 202], rKnee: [204, 198],
      lAnkle: [100, 256], rAnkle: [208, 256],
      facing: 'right',
    }),
    end: pose({
      head: [212, 74], neck: [202, 92],
      lShoulder: [196, 102], rShoulder: [204, 104],
      lElbow: [230, 114], rElbow: [234, 118],
      lWrist: [264, 102], rWrist: [264, 106],
      pelvis: [182, 158], lHip: [176, 160], rHip: [186, 160],
      lKnee: [140, 206], rKnee: [222, 198],
      lAnkle: [100, 256], rAnkle: [212, 256],
      facing: 'right',
    }),
  },

  hip_90_90: {
    id: 'hip_90_90',
    props: ['mat'],
    highlights: ['glutes', 'outer_hip', 'hip_flexor'],
    arrows: [{ d: 'M 134 196 Q 180 162 226 196', bidirectional: true }],
    start: pose({
      head: [180, 134], neck: [180, 154],
      lShoulder: [158, 164], rShoulder: [202, 164],
      lElbow: [144, 198], rElbow: [214, 198],
      lWrist: [136, 232], rWrist: [222, 232],
      pelvis: [180, 224], lHip: [166, 226], rHip: [194, 226],
      lKnee: [124, 240], rKnee: [222, 246],
      lAnkle: [152, 256], rAnkle: [256, 234],
      facing: 'front',
    }),
    end: pose({
      head: [180, 134], neck: [180, 154],
      lShoulder: [158, 164], rShoulder: [202, 164],
      lElbow: [144, 198], rElbow: [214, 198],
      lWrist: [136, 232], rWrist: [222, 232],
      pelvis: [180, 224], lHip: [166, 226], rHip: [194, 226],
      lKnee: [138, 246], rKnee: [236, 240],
      lAnkle: [104, 234], rAnkle: [208, 256],
      facing: 'front',
    }),
  },

  supported_deep_squat: {
    id: 'supported_deep_squat',
    props: ['wall_right'],
    highlights: ['glutes', 'quads', 'calves'],
    arrows: [{ d: 'M 140 160 L 140 214' }],
    start: pose({
      head: [166, 86], neck: [162, 106],
      lShoulder: [156, 116], rShoulder: [164, 118],
      lElbow: [206, 122], rElbow: [212, 126],
      lWrist: [256, 122], rWrist: [260, 126],
      pelvis: [146, 170], lHip: [142, 172], rHip: [150, 172],
      lKnee: [190, 200], rKnee: [196, 202],
      lAnkle: [182, 256], rAnkle: [190, 256],
      facing: 'right',
    }),
    end: pose({
      head: [168, 130], neck: [162, 150],
      lShoulder: [156, 160], rShoulder: [164, 162],
      lElbow: [206, 156], rElbow: [212, 160],
      lWrist: [256, 146], rWrist: [260, 150],
      pelvis: [144, 220], lHip: [140, 220], rHip: [148, 222],
      lKnee: [200, 206], rKnee: [206, 208],
      lAnkle: [182, 256], rAnkle: [190, 256],
      facing: 'right',
    }),
  },

  // =========================================================================
  // PATELLA STABILIZATION & RETURN-TO-TENNIS PROTOCOL (PHASES 1–4 + TESTS)
  // =========================================================================
  tk_quad_slr: {
    id: 'tk_quad_slr',
    props: ['mat'],
    highlights: ['vmo', 'quads'],
    arrows: [{ d: 'M 280 236 Q 292 204 274 176' }],
    start: pose({
      head: [90, 236], neck: [108, 240],
      lShoulder: [120, 242], rShoulder: [124, 244],
      lElbow: [148, 246], rElbow: [152, 248],
      lWrist: [178, 248], rWrist: [182, 250],
      pelvis: [188, 246], lHip: [186, 244], rHip: [192, 246],
      lKnee: [228, 200], rKnee: [240, 248],
      lAnkle: [256, 252], rAnkle: [292, 250],
      facing: 'up',
    }),
    end: pose({
      head: [90, 236], neck: [108, 240],
      lShoulder: [120, 242], rShoulder: [124, 244],
      lElbow: [148, 246], rElbow: [152, 248],
      lWrist: [178, 248], rWrist: [182, 250],
      pelvis: [188, 246], lHip: [186, 244], rHip: [192, 246],
      lKnee: [228, 200], rKnee: [236, 218],
      lAnkle: [256, 252], rAnkle: [280, 188],
      facing: 'up',
    }),
  },

  tk_patrick_step: {
    id: 'tk_patrick_step',
    props: ['step_low'],
    highlights: ['vmo', 'quads', 'glutes'],
    arrows: [{ d: 'M 234 198 L 234 252', bidirectional: true }],
    start: pose({
      head: [174, 48], neck: [174, 68],
      lShoulder: [154, 78], rShoulder: [194, 78],
      lElbow: [144, 114], rElbow: [204, 114],
      lWrist: [152, 138], rWrist: [196, 138],
      pelvis: [174, 136], lHip: [162, 138], rHip: [186, 138],
      lKnee: [164, 188], rKnee: [196, 188],
      lAnkle: [164, 234], rAnkle: [204, 230],
      facing: 'front',
    }),
    end: pose({
      head: [172, 74], neck: [172, 94],
      lShoulder: [152, 104], rShoulder: [192, 104],
      lElbow: [142, 138], rElbow: [202, 138],
      lWrist: [152, 160], rWrist: [194, 160],
      pelvis: [172, 160], lHip: [160, 162], rHip: [184, 162],
      lKnee: [164, 198], rKnee: [206, 210],
      lAnkle: [164, 234], rAnkle: [222, 256],
      facing: 'front',
    }),
  },

  tk_wall_sit_towel: {
    id: 'tk_wall_sit_towel',
    props: ['wall_left', 'towel_knee'],
    highlights: ['vmo', 'quads'],
    arrows: [{ d: 'M 164 152 L 164 188' }],
    start: pose({
      head: [108, 94], neck: [106, 114],
      lShoulder: [104, 124], rShoulder: [110, 126],
      lElbow: [108, 160], rElbow: [116, 162],
      lWrist: [126, 190], rWrist: [134, 192],
      pelvis: [106, 184], lHip: [104, 186], rHip: [110, 186],
      lKnee: [168, 194], rKnee: [174, 196],
      lAnkle: [170, 256], rAnkle: [176, 256],
      facing: 'right',
    }),
    end: pose({
      head: [108, 102], neck: [106, 122],
      lShoulder: [104, 132], rShoulder: [110, 134],
      lElbow: [108, 168], rElbow: [116, 170],
      lWrist: [128, 196], rWrist: [136, 198],
      pelvis: [106, 192], lHip: [104, 194], rHip: [110, 194],
      lKnee: [170, 198], rKnee: [176, 200],
      lAnkle: [170, 256], rAnkle: [176, 256],
      facing: 'right',
    }),
  },

  tk_sl_wall_sit: {
    id: 'tk_sl_wall_sit',
    props: ['wall_left'],
    highlights: ['vmo', 'quads'],
    arrows: [{ d: 'M 198 238 Q 228 220 236 192' }],
    start: pose({
      head: [108, 102], neck: [106, 122],
      lShoulder: [104, 132], rShoulder: [110, 134],
      lElbow: [108, 168], rElbow: [116, 170],
      lWrist: [130, 192], rWrist: [138, 194],
      pelvis: [106, 192], lHip: [104, 194], rHip: [110, 194],
      lKnee: [170, 198], rKnee: [176, 200],
      lAnkle: [170, 256], rAnkle: [176, 256],
      facing: 'right',
    }),
    end: pose({
      head: [108, 102], neck: [106, 122],
      lShoulder: [104, 132], rShoulder: [110, 134],
      lElbow: [108, 168], rElbow: [116, 170],
      lWrist: [130, 192], rWrist: [138, 194],
      pelvis: [106, 192], lHip: [104, 194], rHip: [110, 194],
      lKnee: [170, 198], rKnee: [176, 194],
      lAnkle: [170, 256], rAnkle: [234, 194],
      facing: 'right',
    }),
  },

  tk_single_leg_balance: {
    id: 'tk_single_leg_balance',
    props: ['mat'],
    highlights: ['vmo', 'outer_hip', 'calves'],
    arrows: [{ d: 'M 150 202 L 182 202', bidirectional: true }],
    start: pose({
      head: [180, 56], neck: [180, 76],
      lShoulder: [158, 88], rShoulder: [202, 88],
      lElbow: [144, 120], rElbow: [216, 120],
      lWrist: [156, 146], rWrist: [204, 146],
      pelvis: [180, 148], lHip: [168, 150], rHip: [192, 150],
      lKnee: [168, 202], rKnee: [204, 190],
      lAnkle: [168, 256], rAnkle: [212, 232],
      facing: 'front',
    }),
    end: pose({
      head: [180, 62], neck: [180, 82],
      lShoulder: [158, 94], rShoulder: [202, 94],
      lElbow: [136, 118], rElbow: [224, 118],
      lWrist: [122, 134], rWrist: [238, 134],
      pelvis: [180, 154], lHip: [168, 156], rHip: [192, 156],
      lKnee: [168, 204], rKnee: [206, 192],
      lAnkle: [168, 256], rAnkle: [214, 234],
      facing: 'front',
    }),
  },

  tk_clock_reaches: {
    id: 'tk_clock_reaches',
    props: ['clock_ring'],
    highlights: ['vmo', 'outer_hip', 'glutes'],
    arrows: [{ d: 'M 218 250 Q 252 246 266 232', bidirectional: true }],
    start: pose({
      head: [172, 62], neck: [172, 82],
      lShoulder: [152, 94], rShoulder: [192, 94],
      lElbow: [142, 126], rElbow: [202, 126],
      lWrist: [154, 148], rWrist: [192, 148],
      pelvis: [172, 154], lHip: [162, 156], rHip: [184, 156],
      lKnee: [164, 206], rKnee: [196, 202],
      lAnkle: [164, 256], rAnkle: [214, 248],
      facing: 'front',
    }),
    end: pose({
      head: [168, 76], neck: [168, 96],
      lShoulder: [148, 108], rShoulder: [188, 108],
      lElbow: [132, 132], rElbow: [206, 132],
      lWrist: [124, 148], rWrist: [214, 148],
      pelvis: [168, 166], lHip: [158, 168], rHip: [180, 168],
      lKnee: [164, 210], rKnee: [222, 214],
      lAnkle: [164, 256], rAnkle: [264, 250],
      facing: 'front',
    }),
  },

  tk_lateral_lunge: {
    id: 'tk_lateral_lunge',
    props: ['mat'],
    highlights: ['glutes', 'quads', 'outer_hip'],
    arrows: [{ d: 'M 196 154 L 252 178', bidirectional: true }],
    start: pose({
      head: [180, 56], neck: [180, 76],
      lShoulder: [158, 88], rShoulder: [202, 88],
      lElbow: [150, 124], rElbow: [210, 124],
      lWrist: [162, 140], rWrist: [198, 140],
      pelvis: [180, 146], lHip: [168, 148], rHip: [192, 148],
      lKnee: [168, 202], rKnee: [192, 202],
      lAnkle: [168, 256], rAnkle: [192, 256],
      facing: 'front',
    }),
    end: pose({
      head: [226, 98], neck: [222, 118],
      lShoulder: [202, 128], rShoulder: [242, 128],
      lElbow: [196, 160], rElbow: [248, 160],
      lWrist: [212, 174], rWrist: [232, 174],
      pelvis: [214, 182], lHip: [198, 184], rHip: [228, 184],
      lKnee: [148, 218], rKnee: [258, 202],
      lAnkle: [98, 256], rAnkle: [258, 256],
      facing: 'front',
    }),
  },

  tk_drop_stick: {
    id: 'tk_drop_stick',
    props: ['mat'],
    highlights: ['quads', 'vmo', 'glutes'],
    arrows: [{ d: 'M 244 84 L 244 166' }],
    start: pose({
      head: [180, 44], neck: [180, 64],
      lShoulder: [158, 76], rShoulder: [202, 76],
      lElbow: [150, 44], rElbow: [210, 44],
      lWrist: [154, 18], rWrist: [206, 18],
      pelvis: [180, 134], lHip: [168, 136], rHip: [192, 136],
      lKnee: [168, 188], rKnee: [192, 188],
      lAnkle: [168, 240], rAnkle: [192, 240],
      facing: 'front',
    }),
    end: pose({
      head: [180, 96], neck: [180, 114],
      lShoulder: [158, 124], rShoulder: [202, 124],
      lElbow: [140, 152], rElbow: [220, 152],
      lWrist: [128, 176], rWrist: [232, 176],
      pelvis: [180, 180], lHip: [164, 182], rHip: [196, 182],
      lKnee: [154, 212], rKnee: [206, 212],
      lAnkle: [154, 256], rAnkle: [206, 256],
      facing: 'front',
    }),
  },

  tk_split_step: {
    id: 'tk_split_step',
    props: [],
    highlights: ['quads', 'calves', 'vmo'],
    arrows: [{ d: 'M 152 248 L 116 254' }, { d: 'M 208 248 L 244 254' }],
    cycleMs: 1600,
    start: pose({
      head: [180, 56], neck: [180, 76],
      lShoulder: [158, 86], rShoulder: [202, 86],
      lElbow: [144, 118], rElbow: [216, 118],
      lWrist: [164, 130], rWrist: [196, 130],
      pelvis: [180, 144], lHip: [168, 146], rHip: [192, 146],
      lKnee: [168, 194], rKnee: [192, 194],
      lAnkle: [168, 242], rAnkle: [192, 242],
      facing: 'front',
    }),
    end: pose({
      head: [180, 96], neck: [180, 114],
      lShoulder: [156, 124], rShoulder: [204, 124],
      lElbow: [138, 152], rElbow: [222, 152],
      lWrist: [158, 160], rWrist: [202, 160],
      pelvis: [180, 180], lHip: [162, 182], rHip: [198, 182],
      lKnee: [132, 214], rKnee: [228, 214],
      lAnkle: [122, 256], rAnkle: [238, 256],
      facing: 'front',
    }),
  },

  tk_skater_stick: {
    id: 'tk_skater_stick',
    props: [],
    highlights: ['outer_hip', 'glutes', 'vmo'],
    arrows: [{ d: 'M 118 176 Q 184 140 246 176' }],
    start: pose({
      head: [116, 86], neck: [118, 106],
      lShoulder: [100, 116], rShoulder: [136, 116],
      lElbow: [88, 148], rElbow: [156, 142],
      lWrist: [102, 168], rWrist: [174, 148],
      pelvis: [118, 172], lHip: [106, 174], rHip: [130, 174],
      lKnee: [114, 214], rKnee: [154, 212],
      lAnkle: [114, 256], rAnkle: [176, 242],
      facing: 'right',
    }),
    end: pose({
      head: [244, 88], neck: [242, 108],
      lShoulder: [224, 118], rShoulder: [260, 118],
      lElbow: [204, 144], rElbow: [274, 148],
      lWrist: [222, 158], rWrist: [262, 168],
      pelvis: [242, 174], lHip: [230, 176], rHip: [254, 176],
      lKnee: [208, 218], rKnee: [248, 214],
      lAnkle: [184, 246], rAnkle: [248, 256],
      facing: 'front',
    }),
  },

  tk_decel_3step: {
    id: 'tk_decel_3step',
    props: [],
    highlights: ['outer_hip', 'quads', 'vmo'],
    arrows: [{ d: 'M 92 246 L 238 246' }, { d: 'M 272 184 L 272 222' }],
    start: pose({
      head: [118, 72], neck: [116, 92],
      lShoulder: [104, 102], rShoulder: [128, 102],
      lElbow: [94, 134], rElbow: [142, 132],
      lWrist: [112, 148], rWrist: [156, 140],
      pelvis: [114, 158], lHip: [106, 160], rHip: [124, 160],
      lKnee: [96, 206], rKnee: [144, 204],
      lAnkle: [82, 256], rAnkle: [158, 250],
      facing: 'right',
    }),
    end: pose({
      head: [244, 96], neck: [240, 116],
      lShoulder: [222, 126], rShoulder: [258, 126],
      lElbow: [204, 154], rElbow: [272, 154],
      lWrist: [198, 170], rWrist: [262, 174],
      pelvis: [234, 180], lHip: [218, 182], rHip: [248, 182],
      lKnee: [194, 216], rKnee: [262, 210],
      lAnkle: [176, 256], rAnkle: [268, 256],
      facing: 'front',
    }),
  },

  tk_shadow_tennis: {
    id: 'tk_shadow_tennis',
    props: [],
    highlights: ['quads', 'calves', 'core'],
    arrows: [{ d: 'M 134 148 Q 204 102 276 124' }],
    start: pose({
      head: [154, 88], neck: [152, 108],
      lShoulder: [134, 118], rShoulder: [170, 118],
      lElbow: [120, 148], rElbow: [188, 148],
      lWrist: [140, 156], rWrist: [172, 156],
      pelvis: [152, 172], lHip: [136, 174], rHip: [168, 174],
      lKnee: [120, 214], rKnee: [186, 214],
      lAnkle: [112, 256], rAnkle: [194, 256],
      facing: 'front',
    }),
    end: pose({
      head: [214, 86], neck: [210, 106],
      lShoulder: [192, 116], rShoulder: [228, 116],
      lElbow: [176, 140], rElbow: [258, 126],
      lWrist: [162, 150], rWrist: [284, 102],
      pelvis: [208, 170], lHip: [192, 172], rHip: [224, 172],
      lKnee: [174, 214], rKnee: [240, 210],
      lAnkle: [160, 256], rAnkle: [248, 256],
      facing: 'right',
    }),
  },

  tk_hop_stick: {
    id: 'tk_hop_stick',
    props: ['mat'],
    highlights: ['vmo', 'quads', 'calves'],
    arrows: [{ d: 'M 122 216 Q 178 148 232 214' }],
    start: pose({
      head: [132, 66], neck: [132, 86],
      lShoulder: [120, 96], rShoulder: [144, 96],
      lElbow: [110, 128], rElbow: [158, 126],
      lWrist: [104, 152], rWrist: [172, 144],
      pelvis: [130, 152], lHip: [124, 154], rHip: [138, 154],
      lKnee: [112, 198], rKnee: [142, 196],
      lAnkle: [100, 232], rAnkle: [142, 246],
      facing: 'right',
    }),
    end: pose({
      head: [226, 92], neck: [224, 112],
      lShoulder: [210, 122], rShoulder: [236, 122],
      lElbow: [194, 150], rElbow: [254, 150],
      lWrist: [186, 172], rWrist: [262, 168],
      pelvis: [220, 178], lHip: [212, 180], rHip: [228, 180],
      lKnee: [196, 216], rKnee: [238, 214],
      lAnkle: [182, 244], rAnkle: [236, 256],
      facing: 'right',
    }),
  },
};
