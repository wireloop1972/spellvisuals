### ECS Battlemap Spell Targeting Visuals — Developer Guide

This document specifies the entities, components, systems, and Three.js guidelines to build a standalone sandbox for spell targeting and casting visuals with modern GPU-accelerated animations. It matches the current ECS structures so you can later drop visuals back into the main system without schema mismatches.

## 🚀 New Animation Architecture (2024)

The spell system now includes a modern **GPU-accelerated animation engine** with:
- **Custom vertex/fragment shaders** for particle animation
- **Smooth interpolation and easing functions**
- **Real-time particle physics** with gravity, turbulence, and velocity
- **Professional visual effects** with 60fps performance
- **Quality scaling** from 200 to 2000 particles based on hardware

### Goals
- **Align** with existing ECS components/systems used by the battlemap.
- **Define** exact spell metadata (targeting, saves, range, AoE) used in the app.
- **Provide** Three.js variables and minimal builder functions for a visual sandbox.
- **Include** sample data for a spellcaster player and a goblin, plus default initiative order.

### Coordinate System & Units
- Grid uses 1 unit = 5 ft. Convert feet to units using `feet / 5`.
- Ground plane y ≈ 0.0–0.02; render selection/preview slightly above ground to avoid z-fighting.

### Existing ECS Components (authoritative)

These are already present and should be treated as canonical when designing the sandbox types.

```ts
// engine/ecs/components/TransformComponent.ts (summary)
export interface Vector3 { x: number; y: number; z: number }
export class TransformComponent {
  readonly type = 'transform';
  position: Vector3; rotation: Vector3; scale: Vector3;
}

// engine/ecs/components/RenderComponent.ts (summary)
export interface RenderData { modelId: string; materialId?: string; visible: boolean; opacity: number; scale: number; color?: string }
export class RenderComponent { readonly type = 'render'; /* fields above */ }

// engine/ecs/components/CharacterComponent.ts (summary)
// Maps D&D 5e data or legacy data to a unified interface.
export class CharacterComponent {
  readonly type = 'character';
  name: string; armorClass: number; speed: number; abilities: any;
  savingThrows: Record<string, number>; skills: Record<string, number>;
  proficiencyBonus: number;
  // 5e helpers: getSpellcasting(), getAttacks(), getInitiative(), getSavingThrow(...)
}

// engine/ecs/components/HealthComponent.ts (summary)
export class HealthComponent {
  readonly type = 'health';
  currentHp: number; maxHp: number; temporaryHp: number; isDead: boolean;
}

// engine/ecs/components/SpellMetadataComponent.ts (summary)
// Holds cached EnhancedSpellData for all spells in-session.
export class SpellMetadataComponent { readonly type = 'spellmetadata'; /* helpers: getSpellByName, getCombatSpells, etc. */ }
```

### Spell Metadata (authoritative interface)

Copy of the interface used by the app for metadata enrichment and targeting rules.

```ts
// lib/spell-meta-manager.ts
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
```

Notes:
- `rangeFeet` and `aoeSizeFeet` must be converted to world units via `feet / 5`.
- `attackKind` dictates if visuals also need attack roll, save, or auto-apply feedback.
- AoE identification comes from `targetingType` plus `aoeSizeFeet`.

### Entities in the Sandbox
- `pc_mage`: player spellcaster
- `mob_goblin_1`: goblin enemy
- `spell-metadata`: optional singleton entity with `spellmetadata` component

### Visual-only Components (sandbox-only)

These components are for the visual prototype; they do not alter rules. Keep them separate so you can integrate without changing combat logic.

```ts
export type TargetingMode =
  | 'none' | 'single' | 'self' | 'touch' | 'line' | 'cone' | 'sphere' | 'cylinder';

export interface TargetingPreviewComponent {
  readonly type: 'targetingPreview';
  mode: TargetingMode;
  casterId: string;
  spellName: string;
  origin: { x: number; y: number; z: number };
  aim: { x: number; y: number; z: number };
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
```

### Systems (sandbox)
- `SpellMetadataSystem` (existing): loads and caches spell data once per session; exposes computed flags like `targetingType`, `rangeFeet`, `aoeSizeFeet`.
- `TargetingVisualizationSystem` (new): reads `TargetingPreviewComponent` + metadata to render range/aim/aoe meshes.
- `SelectionRenderSystem` (new): renders selection rings and highlights for chosen entities.
- `AnimatedSpellSystem` (new): **GPU-accelerated particle animation system** with custom shaders for realistic spell effects.
- `ProfessionalSpellSystem` (existing): handles spell targeting logic and basic visual effects.
- `ECSRenderSystem` (existing): draws grid, entities, lights, fog.

### Animation System Architecture

```typescript
// Modern GPU-accelerated particle system
export class AnimatedSpellSystem {
  // Custom vertex shader for particle physics
  private vertexShader: string; // Handles position, velocity, gravity, turbulence
  
  // Custom fragment shader for visual effects  
  private fragmentShader: string; // Handles color mixing, glow effects, fade
  
  // Real-time animation updates
  public updateAnimations(): void; // Called every frame (60fps)
}

// Animation configuration
interface AnimatedSpellConfig {
  type: 'projectile' | 'cone_aoe' | 'sphere_aoe' | 'line_aoe' | 'caster_aura';
  element: SpellElement; // Fire, ice, lightning, acid, etc.
  particleCount: number; // 200-2000 based on quality
  lifetime: number; // Effect duration in seconds
  startPosition: THREE.Vector3;
  endPosition?: THREE.Vector3;
  direction?: THREE.Vector3;
  speed: number; // Particle velocity
  spread: number; // Particle dispersion
}
```

### Three.js Visual Guidelines

#### Traditional Geometry (Static Visuals)
- Grid: cell size 1 (5 ft per square). Ground y ≈ 0.0–0.02.
- Selection ring: `THREE.RingGeometry(inner=radius-0.02, outer=radius, segments=64)`.
- Range preview: disc using `THREE.CylinderGeometry(radius, radius, 0.02)` placed at caster y.
- Beam/projectile: slim `CylinderGeometry` or `Line` from caster to aim; clamp length ≤ `rangeUnits`.
- Cone: `ConeGeometry(radius=rangeUnits * tan(angle/2), height=rangeUnits)`; aim from caster toward pointer.
- Sphere AoE: `SphereGeometry(radius=aoeUnits)` at aim; lift slightly for visibility.
- Cylinder AoE: `CylinderGeometry(radius=aoeUnits, height=0.2)` centered at ground.
- Materials: use `transparent: true`, `opacity: 0.25`, emissive color by damage type; disable `depthWrite` for overlays.

#### Modern GPU Animation (Dynamic Effects)
- **Particle Systems**: Use `THREE.Points` with `BufferGeometry` for thousands of particles
- **Custom Shaders**: Vertex shaders handle physics, fragment shaders handle visuals
- **Animation Loop**: Update shader uniforms every frame for real-time effects
- **Quality Scaling**: Adjust particle count (200-2000) based on performance
- **Physics Simulation**: GPU-calculated gravity, turbulence, velocity, and fade
- **Professional Textures**: Procedurally generated with radial gradients and noise
- **Blending Modes**: `AdditiveBlending` for fire/lightning, `NormalBlending` for ice/acid

Damage color palette (align with combat visuals):

```ts
function colorForDamageType(d?: string): string {
  switch (d) {
    case 'fire': return '#ff6b35';
    case 'cold': return '#3b82f6';
    case 'lightning': return '#eab308';
    case 'acid': return '#10b981';
    case 'poison': return '#8b5cf6';
    case 'necrotic': return '#6b7280';
    case 'radiant': return '#fbbf24';
    case 'psychic': return '#ec4899';
    case 'thunder': return '#0ea5e9';
    case 'force': return '#8b5cf6';
    default: return '#6366f1';
  }
}
```

### Visual Planning Types

```ts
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

export function planFromMeta(meta: SpellMeta): SpellVisualPlan {
  const targeting = (meta.targetingType ?? 'single') as TargetingMode;
  const rangeUnits = (meta.rangeFeet ?? 30) / 5;
  const aoeUnits = meta.aoeSizeFeet ? meta.aoeSizeFeet / 5 : undefined;
  return {
    spellName: '',
    targeting,
    rangeUnits,
    aoeUnits,
    lineLengthUnits: targeting === 'line' ? rangeUnits : undefined,
    coneAngleDeg: targeting === 'cone' ? 60 : undefined,
    damageColor: undefined,
    showRangeBubble: targeting !== 'self',
    selectionStyle: 'ring',
  };
}
```

### Dummy Scene Data

```ts
export const GRID_FEET_PER_UNIT = 5;
export const GROUND_Y = 0.02;

export const entities = [
  {
    id: 'pc_mage',
    components: {
      transform: { position: { x: 0, y: GROUND_Y, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      render:    { modelId: 'human_mage', visible: true, opacity: 1, scale: 1, color: '#ffffff' },
      character: {
        name: 'Aeren', class: 'Wizard', subclass: null, level: 3, race: 'High Elf', background: 'Sage',
        alignment: 'NG', experience_points: 900, inspiration: false, proficiency_bonus: 2,
        ability_scores: { strength: 8, dexterity: 14, constitution: 12, intelligence: 16, wisdom: 12, charisma: 10 },
        saving_throws: { strength: false, dexterity: false, constitution: false, intelligence: true, wisdom: true, charisma: false },
        skills: { arcana: { proficient: true, expertise: false }, perception: { proficient: false, expertise: false } } as any,
        armor_class: 13, initiative: 2, speed: 6, hit_point_maximum: 18, current_hit_points: 18, temporary_hit_points: 0,
        hit_dice: '3d6', death_saves: { successes: 0, failures: 0 }, attacks: [], actions: [], proficiencies: {} as any,
        features_traits: [],
        spellcasting: {
          spell_ability: 'intelligence', spell_save_dc: 13, spell_attack_bonus: 5,
          cantrips_known: ['Fire Bolt'], prepared_spells: ['Burning Hands'],
          slots_total: { 1: 4, 2: 0, 3: 0 }, slots_expended: { 1: 0, 2: 0, 3: 0 },
        },
        personality_traits: '', ideals: '', bonds: '', flaws: '', notes: '', equipment: ['quarterstaff'],
      },
      health:    { maxHp: 18, currentHp: 18, temporaryHp: 0 },
      selection: { selected: true, highlightColor: '#4ade80', ringRadius: 0.5, ringThickness: 0.02 },
    },
  },
  {
    id: 'mob_goblin_1',
    components: {
      transform: { position: { x: 6, y: GROUND_Y, z: -2 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } },
      render:    { modelId: 'goblin', visible: true, opacity: 1, scale: 1, color: '#9acd32' },
      character: {
        name: 'Goblin', type: 'monster', level: 1, armorClass: 15, speed: 6,
        abilities: { strength: 8, dexterity: 14, constitution: 10, intelligence: 10, wisdom: 8, charisma: 8 },
        savingThrows: { dexterity: 2 }, skills: { stealth: 6 }, proficiencyBonus: 2,
      },
      health: { maxHp: 7, currentHp: 7, temporaryHp: 0 },
      selection: { selected: false, highlightColor: '#ef4444', ringRadius: 0.45, ringThickness: 0.02 },
    },
  },
] as const;

export const initiativeOrder = ['pc_mage', 'mob_goblin_1'];
export const currentTurnIndex = 0;
export const round = 1;
```

### Example Spell Metadata for Sandbox

```ts
export const spellMeta: Record<string, SpellMeta> = {
  'Fire Bolt': {
    active: true, combatUse: true,
    targetingType: 'single', rangeFeet: 120,
    attackKind: 'attackRoll', damageDice: '1d10', damageType: 'fire',
    scaling: 'cantrip', tags: ['projectile', 'ranged', 'evocation'],
  },
  'Burning Hands': {
    active: true, combatUse: true,
    targetingType: 'cone', rangeFeet: 0, aoeSizeFeet: 15,
    attackKind: 'save', saveType: 'dex', halfOnSave: true,
    damageDice: '3d6', damageType: 'fire', concentration: false, durationSeconds: 0,
    tags: ['aoe', 'close', 'evocation'],
  },
};
```

### Minimal Visual Builder

```ts
export function buildVisualMeshes(
  plan: SpellVisualPlan,
  casterPos: THREE.Vector3,
  aimPos: THREE.Vector3,
  damageColor: string,
): THREE.Object3D[] {
  const meshes: THREE.Object3D[] = [];
  const mat = new THREE.MeshStandardMaterial({
    color: damageColor,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });

  if (plan.showRangeBubble) {
    const r = plan.rangeUnits;
    const g = new THREE.CylinderGeometry(r, r, 0.02, 48);
    const m = new THREE.Mesh(g, mat);
    m.position.copy(casterPos).setY(0.03);
    meshes.push(m);
  }

  switch (plan.targeting) {
    case 'single': {
      const dir = new THREE.Vector3().subVectors(aimPos, casterPos);
      const len = Math.min(dir.length(), plan.rangeUnits);
      const g = new THREE.CylinderGeometry(0.05, 0.05, len, 16);
      const m = new THREE.Mesh(g, mat);
      m.position.copy(casterPos).addScaledVector(dir.normalize(), len / 2).setY(0.1);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      meshes.push(m);
      break;
    }
    case 'cone': {
      const len = plan.aoeUnits ?? 3;
      const radius = len * Math.tan(((plan.coneAngleDeg ?? 60) * Math.PI) / 360);
      const g = new THREE.ConeGeometry(radius, len, 48, 1, true);
      const m = new THREE.Mesh(g, mat);
      const dir = new THREE.Vector3().subVectors(aimPos, casterPos).setY(0).normalize();
      m.position.copy(casterPos).setY(0.1);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      meshes.push(m);
      break;
    }
    case 'sphere': {
      const r = plan.aoeUnits ?? 3;
      const g = new THREE.SphereGeometry(r, 32, 16);
      const m = new THREE.Mesh(g, mat);
      m.position.copy(aimPos).setY(r);
      meshes.push(m);
      break;
    }
    case 'cylinder': {
      const r = plan.aoeUnits ?? 3;
      const g = new THREE.CylinderGeometry(r, r, 0.2, 48);
      const m = new THREE.Mesh(g, mat);
      m.position.copy(aimPos).setY(0.1);
      meshes.push(m);
      break;
    }
    case 'line': {
      const dir = new THREE.Vector3().subVectors(aimPos, casterPos).setY(0);
      const len = Math.min(dir.length(), plan.lineLengthUnits ?? plan.rangeUnits);
      const g = new THREE.CylinderGeometry(0.2, 0.2, len, 16);
      const m = new THREE.Mesh(g, mat);
      m.position.copy(casterPos).addScaledVector(dir.normalize(), len / 2).setY(0.1);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      meshes.push(m);
      break;
    }
  }

  return meshes;
}
```

### Integration Notes
- Visual state should live in separate components (`targetingPreview`, `selection`) so it can be merged back without altering combat rules.
- Use `SpellMetadataSystem` for cached spell data; derive visual plan with `planFromMeta(meta)`.
- Use `CharacterComponent.getSpellcasting()` for UI overlays (DC, attack bonus).
- Keep geometry runtime-light (low segment counts) for a responsive sandbox.


