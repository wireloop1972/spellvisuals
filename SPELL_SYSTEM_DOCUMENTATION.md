# Spell Targeting and Effects System Documentation

## Overview

This document provides comprehensive documentation for the spell targeting and visual effects system implemented in the Three.js/React battlemap application. The system is designed to be expandable, performant, and visually impressive while maintaining clean code architecture.

## 🆕 Recent Updates (Current Session)

### **Acid Splash Improvements** ✅
- **Fixed geometric wireframe lines** in sphere AoE targeting - now uses smooth translucent spheres
- **Fixed casting trigger issues** - sphere spells now cast reliably when clicking after targeting
- **Enhanced targeting logic** with proper range validation and improved user feedback
- **Improved visual quality** with layered sphere, ground circle, and rim indicators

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
- **`sphere`**: Spherical area (Fireball, Ice Storm, **Acid Splash**)
- **`cylinder`**: Cylindrical area (Flame Strike)
- **`line`**: Line area of effect (Lightning Bolt)
- **`self`**: Self-targeting (Shield, Mage Armor)
- **`touch`**: Touch range (Cure Wounds, Inflict Wounds)

### Currently Implemented Spells

#### **Working Spells** ✅
1. **Fire Bolt** - Single target projectile with fire effects
2. **Burning Hands** - 15-foot cone AoE with fire particles
3. **Cone of Cold** - 60-foot cone AoE with ice effects
4. **Acid Splash** - 5-foot radius sphere AoE with acid effects (Recently Fixed)

#### **Spell Behaviors**
- **Single Target**: Click directly on entities within range
- **Cone AoE**: Move mouse to aim, click when entities show yellow rings
- **Sphere AoE**: Move mouse to target location, click anywhere within range (entities in splash radius take damage)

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
- **Sphere**: Smooth translucent sphere with ground circle and rim (Acid Splash) - **No wireframe lines**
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
5. **✅ FIXED: Acid Splash geometric lines**: Updated `createSphereAoE()` to use smooth meshes instead of `EdgesGeometry`
6. **✅ FIXED: Acid Splash not casting**: Updated ground click logic to allow sphere spells without requiring affected entities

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

## Advanced Shader Integration

### Custom GLSL Shaders

The system is architected to support advanced shader-based effects using Three.js ShaderMaterial and RawShaderMaterial.

#### Shader Architecture

```typescript
interface ShaderConfig {
  vertexShader: string;
  fragmentShader: string;
  uniforms: Record<string, THREE.IUniform>;
  attributes?: Record<string, THREE.BufferAttribute>;
  defines?: Record<string, any>;
}

class AdvancedShaderSystem {
  createLightningShader(config: LightningConfig): THREE.ShaderMaterial;
  createVolumetricShader(config: VolumetricConfig): THREE.ShaderMaterial;
  createDistortionShader(config: DistortionConfig): THREE.ShaderMaterial;
}
```

#### Lightning Effects Implementation

Based on research into procedural lightning generation and shader techniques:

##### **Procedural Lightning Generation**
```glsl
// Fragment Shader for Lightning Bolt
uniform float time;
uniform vec3 startPos;
uniform vec3 endPos;
uniform float intensity;
uniform float noiseScale;

// Perlin noise function for realistic branching
float noise(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

// Fractal Brownian Motion for complex patterns
float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 6; i++) {
        value += amplitude * noise(p);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return value;
}

void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    
    // Create main lightning path
    float mainBolt = createLightningPath(uv, startPos, endPos, time);
    
    // Add branching using FBM
    float branches = fbm(uv * noiseScale + time * 0.1);
    
    // Combine with step/smoothstep for sharp core and soft edges
    float lightning = step(0.02, mainBolt) * smoothstep(0.0, 0.05, branches);
    
    // Apply glow and color
    vec3 color = vec3(0.5, 0.8, 1.0) * intensity;
    gl_FragColor = vec4(color * lightning, lightning);
}
```

##### **Lightning Bolt Spell Implementation**
```typescript
class LightningBoltEffect extends SpellEffect {
  private lightningMaterial: THREE.ShaderMaterial;
  private lightningGeometry: THREE.PlaneGeometry;
  
  constructor(startPos: THREE.Vector3, endPos: THREE.Vector3) {
    this.lightningMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0.0 },
        startPos: { value: startPos },
        endPos: { value: endPos },
        intensity: { value: 1.0 },
        noiseScale: { value: 2.0 },
        branchingFactor: { value: 0.3 }
      },
      vertexShader: lightningVertexShader,
      fragmentShader: lightningFragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    // Create multiple segments for realistic arcing
    this.createLightningSegments();
  }
  
  private createLightningSegments(): void {
    const segments = this.generateLightningPath(this.startPos, this.endPos);
    segments.forEach(segment => {
      const geometry = new THREE.PlaneGeometry(segment.width, segment.length);
      const mesh = new THREE.Mesh(geometry, this.lightningMaterial);
      mesh.position.copy(segment.position);
      mesh.lookAt(segment.direction);
      this.add(mesh);
    });
  }
  
  public animate(deltaTime: number): void {
    this.lightningMaterial.uniforms.time.value += deltaTime;
    
    // Add flickering effect
    const flicker = Math.random() * 0.3 + 0.7;
    this.lightningMaterial.uniforms.intensity.value = flicker;
    
    // Regenerate path occasionally for dynamic effect
    if (Math.random() < 0.1) {
      this.regenerateLightningPath();
    }
  }
}
```

#### Advanced Particle Shaders

##### **GPU-Accelerated Particle System**
```typescript
class GPUParticleSystem {
  private particleShader: THREE.ShaderMaterial;
  private particleGeometry: THREE.BufferGeometry;
  
  constructor(particleCount: number) {
    // Create instanced geometry for performance
    this.particleGeometry = new THREE.InstancedBufferGeometry();
    
    // Per-particle attributes
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    const lifetimes = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);
    
    this.particleGeometry.setAttribute('position', new THREE.InstancedBufferAttribute(positions, 3));
    this.particleGeometry.setAttribute('velocity', new THREE.InstancedBufferAttribute(velocities, 3));
    this.particleGeometry.setAttribute('lifetime', new THREE.InstancedBufferAttribute(lifetimes, 1));
    this.particleGeometry.setAttribute('size', new THREE.InstancedBufferAttribute(sizes, 1));
    
    this.particleShader = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0.0 },
        deltaTime: { value: 0.016 },
        gravity: { value: new THREE.Vector3(0, -9.8, 0) },
        turbulence: { value: 0.5 }
      },
      vertexShader: gpuParticleVertexShader,
      fragmentShader: gpuParticleFragmentShader
    });
  }
}
```

### Post-Processing Pipeline

#### Bloom and Glow Effects
```typescript
class SpellPostProcessor {
  private bloomPass: UnrealBloomPass;
  private composer: EffectComposer;
  
  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    
    // Bloom for magical glow
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.5,  // strength
      0.4,  // radius
      0.85  // threshold
    );
    this.composer.addPass(this.bloomPass);
  }
  
  public enhanceSpellEffect(spellType: string): void {
    switch (spellType) {
      case 'lightning':
        this.bloomPass.strength = 2.0;
        this.bloomPass.threshold = 0.1;
        break;
      case 'fire':
        this.bloomPass.strength = 1.5;
        this.bloomPass.threshold = 0.3;
        break;
    }
  }
}
```

## Future Enhancements

### Planned Features

1. **Advanced Shader Effects**: 
   - **Lightning Bolt**: Procedural electric arcs with realistic branching
   - **Volumetric Rendering**: 3D fire, smoke, and magical auras
   - **Distortion Effects**: Reality-warping force spells
   - **Crystallization**: Dynamic ice formation and shattering

2. **Enhanced Particle Systems**: 
   - **GPU Compute Shaders**: Physics simulation on GPU
   - **Fluid Dynamics**: Realistic water and acid effects
   - **Smoke Simulation**: Volumetric smoke and vapor

3. **Post-Processing Pipeline**:
   - **Bloom and HDR**: Enhanced magical glow effects
   - **Screen-Space Reflections**: Realistic surface interactions
   - **Temporal Anti-Aliasing**: Smooth particle rendering

4. **Sound Integration**: Spatial audio for spell effects
5. **Networking**: Multiplayer spell synchronization
6. **AI Integration**: Procedural spell effect generation

### Extension Points

The system is designed for easy extension:

- **New Elements**: Add to `SpellElement` type and element configs
- **New Targeting Modes**: Extend `TargetingMode` and add geometry builders
- **Custom Shaders**: Implement `ShaderEffect` interface
- **Performance Profiles**: Add quality presets for different hardware
- **Shader Library**: Modular GLSL shader components for reuse

## Conclusion

This spell system provides a robust, expandable foundation for magical effects in a 3D battlemap application. The combination of precise mathematical calculations, GPU-accelerated rendering, and clean architecture ensures both visual quality and performance scalability.

The system successfully balances:
- **Visual Impact**: Professional-grade spell effects
- **Performance**: Optimized for various hardware capabilities
- **Expandability**: Easy to add new spells and effects
- **Maintainability**: Clean, well-documented code architecture

For questions or contributions, refer to the codebase comments and this documentation.
