// ECS Component Types based on the guide
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

// Core ECS Components (authoritative from the guide)
export interface TransformComponent {
  readonly type: 'transform';
  position: Vector3;
  rotation: Vector3;
  scale: Vector3;
}

export interface RenderData {
  modelId: string;
  materialId?: string;
  visible: boolean;
  opacity: number;
  scale: number;
  color?: string;
}

export interface RenderComponent {
  readonly type: 'render';
  modelId: string;
  materialId?: string;
  visible: boolean;
  opacity: number;
  scale: number;
  color?: string;
}

export interface CharacterComponent {
  readonly type: 'character';
  name: string;
  class?: string;
  subclass?: string | null;
  level?: number;
  race?: string;
  background?: string;
  alignment?: string;
  experience_points?: number;
  inspiration?: boolean;
  proficiency_bonus?: number;
  ability_scores?: {
    strength: number;
    dexterity: number;
    constitution: number;
    intelligence: number;
    wisdom: number;
    charisma: number;
  };
  saving_throws?: Record<string, boolean | number>;
  skills?: Record<string, any>;
  armor_class?: number;
  armorClass?: number;
  initiative?: number;
  speed: number;
  hit_point_maximum?: number;
  current_hit_points?: number;
  temporary_hit_points?: number;
  hit_dice?: string;
  death_saves?: { successes: number; failures: number };
  attacks?: any[];
  actions?: any[];
  proficiencies?: Record<string, any>;
  features_traits?: any[];
  spellcasting?: {
    spell_ability: string;
    spell_save_dc: number;
    spell_attack_bonus: number;
    cantrips_known: string[];
    prepared_spells: string[];
    slots_total: Record<number, number>;
    slots_expended: Record<number, number>;
  };
  personality_traits?: string;
  ideals?: string;
  bonds?: string;
  flaws?: string;
  notes?: string;
  equipment?: string[];
  // Monster-specific fields
  type?: string;
  abilities?: Record<string, number>;
  savingThrows?: Record<string, number>;
  proficiencyBonus?: number;
}

export interface HealthComponent {
  readonly type: 'health';
  currentHp: number;
  maxHp: number;
  temporaryHp: number;
  isDead?: boolean;
}

export interface SpellMetadataComponent {
  readonly type: 'spellmetadata';
  spells: Record<string, SpellMeta>;
}

// Visual-only Components (sandbox-only)
export type TargetingMode =
  | 'none' | 'single' | 'self' | 'touch' | 'line' | 'cone' | 'sphere' | 'cylinder';

export interface TargetingPreviewComponent {
  readonly type: 'targetingPreview';
  mode: TargetingMode;
  casterId: string;
  spellName: string;
  origin: Vector3;
  aim: Vector3;
  rangeUnits: number;
  aoeUnits: number;      // radius for sphere/cylinder, length for cone/line
  color: string;
  opacity: number;
  showValid: boolean;    // toggled by range checks
}

export interface SelectionComponent {
  readonly type: 'selection';
  selected: boolean;
  highlightColor: string;
  ringRadius: number;
  ringThickness: number;
}

// Spell Metadata Interface
export interface SpellMeta {
  active?: boolean;
  combatUse?: boolean;
  targetingType?: 'single' | 'self' | 'touch' | 'line' | 'cone' | 'sphere' | 'cylinder';
  rangeFeet?: number;
  aoeSizeFeet?: number;
  attackKind?: 'attackRoll' | 'save' | 'noRoll';
  saveType?: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
  halfOnSave?: boolean;
  damageDice?: string;
  damageType?: string;
  scaling?: 'cantrip' | 'slot' | 'none';
  upcast?: Record<string, unknown> | null;
  concentration?: boolean;
  durationSeconds?: number | null;
  effects?: Record<string, unknown> | null;
  tags?: string[];
}

// Entity Interface
export interface Entity {
  id: string;
  components: {
    transform?: TransformComponent;
    render?: RenderComponent;
    character?: CharacterComponent;
    health?: HealthComponent;
    selection?: SelectionComponent;
    targetingPreview?: TargetingPreviewComponent;
  };
}

// Visual Planning Types
export interface SpellVisualPlan {
  spellName: string;
  targeting: TargetingMode;
  rangeUnits: number;     // feet/5
  aoeUnits?: number;      // radius or half-width
  lineLengthUnits?: number;
  coneAngleDeg?: number;  // default 60
  damageColor?: string;
  showRangeBubble: boolean;
  selectionStyle: 'ring' | 'pulse' | 'none';
}
