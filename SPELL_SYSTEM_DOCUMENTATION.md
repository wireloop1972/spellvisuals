# Spell Targeting and Effects System Documentation

## Overview

This document provides comprehensive documentation for the spell targeting and visual effects system implemented in the Three.js/React battlemap application. The system is designed to be expandable, performant, and visually impressive while maintaining clean code architecture.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Targeting System](#targeting-system)
3. [Visual Effects System](#visual-effects-system)
4. [Python Calculation Scripts](#python-calculation-scripts)
5. [Adding New Spells](#adding-new-spells)
6. [Performance Considerations](#performance-considerations)
7. [API Reference](#api-reference)

## Architecture Overview

The spell system is built using a modular architecture with clear separation of concerns:

```
├── src/
│   ├── types/ecs.ts              # ECS component definitions
│   ├── data/sceneData.ts         # Initial scene entities
│   ├── utils/spellUtils.ts       # Targeting geometry utilities
│   ├── systems/
│   │   ├── SpellEffectsSystem.ts # Core particle effects engine
│   │   └── SpellEffectManager.ts # High-level spell management
│   └── components/
│       └── SpellScene.tsx        # Main React component
├── scripts/
│   └── spell_effects_calculator.py # Mathematical calculations
└── spell_effects_data.json      # Generated effect parameters
```

### Key Design Principles

1. **Expandability**: Easy to add new spell types and effects
2. **Performance**: GPU-accelerated particles with quality settings
3. **Mathematical Precision**: Python scripts for exact calculations
4. **Clean Architecture**: Separation of targeting, effects, and UI
5. **Type Safety**: Full TypeScript coverage

## Targeting System

### ECS Components

The targeting system uses Entity Component System (ECS) architecture:

#### Core Components

```typescript
// Transform component for positioning
class TransformComponent {
  position: Vector3;
  rotation: Vector3;
  scale: Vector3;
}

// Render component for visual representation
class RenderComponent {
  modelId: string;
  visible: boolean;
  opacity: number;
  scale: number;
  color?: string;
}

// Selection component for targeting
class SelectionComponent {
  selected: boolean;
  highlightColor: string;
  ringRadius: number;
  ringThickness: number;
}

// Targeting preview for spell visualization
interface TargetingPreviewComponent {
  mode: TargetingMode;
  casterId: string;
  spellName: string;
  origin: Vector3;
  aim: Vector3;
  rangeUnits: number;
  aoeUnits: number;
  color: string;
  opacity: number;
  showValid: boolean;
}
```

### Targeting Modes

The system supports multiple targeting modes:

- **`single`**: Single target (Fire Bolt, Eldritch Blast)
- **`cone`**: Cone area of effect (Burning Hands, Cone of Cold)
- **`sphere`**: Spherical area (Fireball, Ice Storm)
- **`cylinder`**: Cylindrical area (Flame Strike)
- **`line`**: Line area of effect (Lightning Bolt)
- **`self`**: Self-targeting (Shield, Mage Armor)
- **`touch`**: Touch range (Cure Wounds, Inflict Wounds)

### Coordinate System

- **1 unit = 5 feet** (D&D standard)
- **Ground plane**: y ≈ 0.0-0.02
- **Model positioning**: Models raised by 0.5 units to prevent sinking

### Range and Area Calculations

Range and area calculations are performed using precise mathematical formulas implemented in Python:

```python
# Example: Cone calculation for Burning Hands
range_units = 15 / 5  # 15 feet = 3 units
cone_angle_degrees = 60
half_angle_radians = math.radians(cone_angle_degrees / 2)

# Calculate cone end points
end_width_half = range_units * math.tan(half_angle_radians)
left_end = [-end_width_half, 0, range_units]
right_end = [end_width_half, 0, range_units]
```

### Visual Targeting Indicators

#### Range Indicators
- **Thin line circles** for range visualization
- **Color coding**: Green (in range), Red (out of range)
- **Hover interaction**: Shows range on entity hover

#### Area of Effect Visualization
- **Cone**: Flat triangle with outline (Burning Hands)
- **Sphere**: Wireframe sphere outline
- **Cylinder**: Wireframe cylinder outline
- **Line**: Flat rectangular plane

#### Selection Rings
- **Selection Ring**: Blue pulsing ring for selected entities
- **Target Ring**: Yellow pulsing ring for targeted entities
- **Hover Ring**: Green/Red pulsing ring based on range

## Visual Effects System

### Architecture

The visual effects system is built on three main components:

1. **SpellEffectsSystem**: Core particle engine with GPU acceleration
2. **SpellEffectManager**: High-level spell management and orchestration
3. **Python Calculators**: Mathematical precision for effect parameters

### Effect Types

#### Projectile Effects (Fire Bolt, Eldritch Blast)
- **Trail particles** along projectile path
- **Element-specific colors** and shader parameters
- **Velocity-based positioning** with randomization

#### Area of Effect (Burning Hands, Fireball)
- **Cone particles** with proper angular distribution
- **Sphere explosion** with radial particle emission
- **Upward force** and turbulence for realistic motion

#### Caster Aura Effects
- **Ring particles** around caster during casting
- **Expanding ground ring** for visual impact
- **Element-specific** colors and animations

#### Damage Text
- **Floating damage numbers** with smooth animation curves
- **Object pooling** for performance optimization
- **Color coding** by damage type (damage, heal, save success/failure)

### Element System

The system supports multiple magical elements with unique visual characteristics:

```typescript
type SpellElement = 'fire' | 'ice' | 'lightning' | 'acid' | 'force' | 
                   'necrotic' | 'radiant' | 'psychic' | 'thunder' | 'poison';
```

#### Element Configurations

Each element has specific visual properties:

- **Fire**: Orange/red colors, heat distortion, flickering
- **Ice**: Blue colors, crystalline effects, frost particles
- **Lightning**: Yellow/white, electric arcs, high flicker speed
- **Acid**: Green colors, bubble effects, corrosion
- **Force**: Purple colors, distortion waves, energy ripples

### Performance Optimization

#### Quality Settings
```typescript
type EffectQuality = 'low' | 'medium' | 'high' | 'ultra';

const PARTICLE_BUDGET = {
  low: 50,
  medium: 150,
  high: 300,
  ultra: 500
};
```

#### GPU Acceleration
- **Shader-based particles** for maximum performance
- **Instanced rendering** for identical particles
- **Automatic cleanup** and memory management
- **Level of detail** based on distance

#### Object Pooling
- **Pre-allocated damage text objects** (20 instances)
- **Reuse without garbage collection**
- **Automatic return to pool** after animation

## Python Calculation Scripts

### Purpose

Python scripts ensure mathematical precision for:
- Geometry calculations (cone vertices, circle points)
- Particle positioning and velocities
- Animation curves and timing
- Performance optimization parameters

### Main Calculator Script

```python
# scripts/spell_effects_calculator.py
class SpellEffectsCalculator:
    def calculate_fire_bolt_effect(self, start_pos, end_pos, quality):
        # Precise trajectory calculation
        
    def calculate_burning_hands_effect(self, caster_pos, direction, quality):
        # Cone particle distribution
        
    def calculate_caster_aura_effect(self, caster_pos, element, duration, quality):
        # Ring particle positioning
```

### Generated Data

The Python script generates `spell_effects_data.json` with:
- Optimized particle counts
- Precise positioning arrays
- Velocity calculations
- Shader parameters
- Animation timings

### Usage

```bash
# Generate effect data
python scripts/spell_effects_calculator.py

# Output: spell_effects_data.json
{
  "fire_bolt_close": {
    "particle_count": 50,
    "trail_positions": [...],
    "base_velocity": [13.4, 0.0, -6.7],
    "colors": ["#ff6b35", "#ff4500", "#ffa500"]
  }
}
```

## Adding New Spells

### Step 1: Define Spell Metadata

Add to `src/utils/spellUtils.ts`:

```typescript
export const spellMeta: Record<string, SpellMeta> = {
  // ... existing spells
  'Magic Missile': {
    name: 'Magic Missile',
    level: 1,
    school: 'Evocation',
    castingTime: '1 action',
    rangeFeet: 120,
    duration: 'Instantaneous',
    damageType: 'force',
    damageRoll: '1d4+1',
    targeting: 'single',
    description: 'Three glowing darts of magical force...'
  }
};
```

### Step 2: Add Python Calculations (if needed)

For complex geometry, add to `scripts/spell_effects_calculator.py`:

```python
def calculate_magic_missile_effect(self, start_pos, targets, quality):
    # Calculate multiple projectile paths
    missiles = []
    for i, target in enumerate(targets):
        # Calculate individual missile trajectory
        trajectory = self.calculate_homing_trajectory(start_pos, target)
        missiles.append(trajectory)
    return missiles
```

### Step 3: Configure Element Mapping

In `SpellEffectManager.ts`, add element detection:

```typescript
private getElementFromSpell(spellMeta: SpellMeta): SpellElement {
  const spellName = spellMeta.name.toLowerCase();
  
  if (spellName.includes('magic missile') || spellName.includes('force')) {
    return 'force';
  }
  // ... other conditions
}
```

### Step 4: Test and Iterate

1. Run Python calculator to generate data
2. Test targeting visualization
3. Test spell effects
4. Adjust parameters as needed

## Performance Considerations

### Particle Budget Management

```typescript
// Automatic quality adjustment based on performance
const fps = performance.now();
if (fps < 30 && currentQuality > 'low') {
  effectManager.setQuality('medium');
}
```

### Memory Management

- **Automatic cleanup** of completed effects
- **Object pooling** for frequently created objects
- **Texture reuse** across similar effects
- **Geometry disposal** on effect completion

### Optimization Techniques

1. **Frustum Culling**: Only render visible effects
2. **Level of Detail**: Reduce particles at distance
3. **Batching**: Group similar particles
4. **Shader Optimization**: Minimize GPU state changes

## API Reference

### SpellEffectManager

#### Constructor
```typescript
constructor(scene: THREE.Scene, quality: EffectQuality = 'medium')
```

#### Methods

##### `startCasting()`
```typescript
startCasting(
  casterId: string,
  spellName: string,
  spellMeta: SpellMeta,
  casterPosition: THREE.Vector3,
  targetPosition?: THREE.Vector3,
  direction?: THREE.Vector3
): string // Returns cast ID
```

##### `showDamage()`
```typescript
showDamage(
  damage: number,
  position: THREE.Vector3,
  damageType: DamageType = 'damage'
): void
```

##### `showSavingThrow()`
```typescript
showSavingThrow(
  success: boolean,
  position: THREE.Vector3
): void
```

##### `cancelCasting()`
```typescript
cancelCasting(castId: string): void
```

##### `setQuality()`
```typescript
setQuality(quality: EffectQuality): void
```

### SpellEffectsSystem

#### Constructor
```typescript
constructor(scene: THREE.Scene, quality: EffectQuality = 'medium')
```

#### Methods

##### `createSpellEffect()`
```typescript
createSpellEffect(
  spellName: string,
  element: SpellElement,
  startPos: THREE.Vector3,
  endPos?: THREE.Vector3,
  direction?: THREE.Vector3
): string // Returns effect ID
```

##### `createCasterAura()`
```typescript
createCasterAura(
  casterId: string,
  element: SpellElement,
  casterPos: THREE.Vector3,
  duration: number = 1.5
): string // Returns effect ID
```

##### `removeEffect()`
```typescript
removeEffect(effectId: string): void
```

### Utility Functions

#### `buildVisualMeshes()`
```typescript
buildVisualMeshes(
  preview: TargetingPreviewComponent
): THREE.Object3D[]
```

#### `createSelectionRing()`
```typescript
createSelectionRing(
  radius: number,
  color: string,
  thickness: number = 0.05
): THREE.Mesh
```

## Troubleshooting

### Common Issues

1. **Models sinking into ground**: Adjust `GROUND_Y + 0.5` in entity positioning
2. **Effects not visible**: Check particle count and quality settings
3. **Performance issues**: Lower quality setting or reduce particle budget
4. **Targeting not working**: Verify raycasting and entity bounds

### Debug Tools

```typescript
// Enable effect debugging
effectManager.setDebugMode(true);

// Log active effects
console.log(effectManager.getActiveCasts());

// Performance monitoring
console.log(`Particle count: ${effectsSystem.getActiveParticleCount()}`);
```

### Performance Monitoring

```typescript
// Monitor FPS and adjust quality
const monitor = new PerformanceMonitor();
monitor.onFPSChange((fps) => {
  if (fps < 30) effectManager.setQuality('low');
  if (fps > 50) effectManager.setQuality('high');
});
```

## Future Enhancements

### Planned Features

1. **Advanced Particle Systems**: Fluid dynamics, smoke simulation
2. **Shader Effects**: Custom GLSL shaders for unique spells
3. **Sound Integration**: Spatial audio for spell effects
4. **Networking**: Multiplayer spell synchronization
5. **AI Integration**: Procedural spell effect generation

### Extension Points

The system is designed for easy extension:

- **New Elements**: Add to `SpellElement` type and element configs
- **New Targeting Modes**: Extend `TargetingMode` and add geometry builders
- **Custom Effects**: Implement `EffectBuilder` interface
- **Performance Profiles**: Add quality presets for different hardware

## Conclusion

This spell system provides a robust, expandable foundation for magical effects in a 3D battlemap application. The combination of precise mathematical calculations, GPU-accelerated rendering, and clean architecture ensures both visual quality and performance scalability.

The system successfully balances:
- **Visual Impact**: Professional-grade spell effects
- **Performance**: Optimized for various hardware capabilities
- **Expandability**: Easy to add new spells and effects
- **Maintainability**: Clean, well-documented code architecture

For questions or contributions, refer to the codebase comments and this documentation.
