import * as THREE from 'three';
import { SpellEffectsSystem, SpellElement, EffectQuality, DamageType } from './SpellEffectsSystem';
import { SpellMeta } from '../types/ecs';

export interface CastingEffect {
  id: string;
  casterId: string;
  spellName: string;
  element: SpellElement;
  startTime: number;
  duration: number;
  casterAuraId?: string;
  mainEffectId?: string;
}

export class SpellEffectManager {
  private scene: THREE.Scene;
  public effectsSystem: SpellEffectsSystem; // Make public for animation access
  private activeCasts: Map<string, CastingEffect> = new Map();
  private quality: EffectQuality = 'medium';
  
  // Element mapping from damage types
  private damageTypeToElement: Record<string, SpellElement> = {
    fire: 'fire',
    cold: 'ice',
    lightning: 'lightning',
    thunder: 'thunder',
    acid: 'acid',
    poison: 'poison',
    necrotic: 'necrotic',
    radiant: 'radiant',
    psychic: 'psychic',
    force: 'force'
  };

  constructor(scene: THREE.Scene, quality: EffectQuality = 'medium') {
    this.scene = scene;
    this.quality = quality;
    this.effectsSystem = new SpellEffectsSystem(scene, quality);
  }

  /**
   * Start casting a spell with full visual effects
   */
  public startCasting(
    casterId: string,
    spellName: string,
    spellMeta: SpellMeta,
    casterPosition: THREE.Vector3,
    targetPosition?: THREE.Vector3,
    direction?: THREE.Vector3
  ): string {
    const castId = `cast_${casterId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Determine element from spell metadata
    const element = this.getElementFromSpell(spellMeta);
    
    // Create caster aura effect
    const casterAuraId = this.effectsSystem.createCasterAura(
      casterId,
      element,
      casterPosition,
      1.5 // Cast duration
    );
    
    // Store casting effect
    const castingEffect: CastingEffect = {
      id: castId,
      casterId,
      spellName,
      element,
      startTime: Date.now(),
      duration: 1500, // 1.5 seconds
      casterAuraId
    };
    
    this.activeCasts.set(castId, castingEffect);
    
    // Schedule main spell effect after casting delay
    setTimeout(() => {
      this.executeSpellEffect(castId, spellMeta, casterPosition, targetPosition, direction);
    }, 800); // Cast for 0.8 seconds before spell fires
    
    return castId;
  }

  /**
   * Execute the main spell effect
   */
  private executeSpellEffect(
    castId: string,
    spellMeta: SpellMeta,
    casterPosition: THREE.Vector3,
    targetPosition?: THREE.Vector3,
    direction?: THREE.Vector3
  ): void {
    const castingEffect = this.activeCasts.get(castId);
    if (!castingEffect) return;

    // Create main spell effect
    const mainEffectId = this.effectsSystem.createSpellEffect(
      castingEffect.spellName,
      castingEffect.element,
      casterPosition,
      targetPosition,
      direction,
      spellMeta
    );

    // Update casting effect with main effect ID
    castingEffect.mainEffectId = mainEffectId;
    this.activeCasts.set(castId, castingEffect);

    // Clean up casting effect after duration
    setTimeout(() => {
      this.completeCasting(castId);
    }, castingEffect.duration - 800); // Remaining duration
  }

  /**
   * Show damage numbers at target location
   */
  public showDamage(
    damage: number,
    position: THREE.Vector3,
    damageType: DamageType = 'damage'
  ): void {
    this.effectsSystem.showDamageText(damage, position, damageType);
  }

  /**
   * Show saving throw result
   */
  public showSavingThrow(
    success: boolean,
    position: THREE.Vector3
  ): void {
    const damageType: DamageType = success ? 'save_success' : 'save_failure';
    const text = success ? 'SAVE!' : 'FAIL!';
    
    // Create a temporary text effect
    this.effectsSystem.showDamageText(0, position, damageType);
  }

  /**
   * Complete a casting effect and clean up
   */
  private completeCasting(castId: string): void {
    const castingEffect = this.activeCasts.get(castId);
    if (!castingEffect) return;

    // Effects are automatically cleaned up by the SpellEffectsSystem
    this.activeCasts.delete(castId);
  }

  /**
   * Cancel an active casting
   */
  public cancelCasting(castId: string): void {
    const castingEffect = this.activeCasts.get(castId);
    if (!castingEffect) return;

    // Remove effects
    if (castingEffect.casterAuraId) {
      this.effectsSystem.removeEffect(castingEffect.casterAuraId);
    }
    if (castingEffect.mainEffectId) {
      this.effectsSystem.removeEffect(castingEffect.mainEffectId);
    }

    this.activeCasts.delete(castId);
  }

  /**
   * Get spell element from spell metadata
   */
  private getElementFromSpell(spellMeta: SpellMeta): SpellElement {
    // Try to determine element from damage type
    if (spellMeta.damageType && this.damageTypeToElement[spellMeta.damageType]) {
      return this.damageTypeToElement[spellMeta.damageType];
    }

    // Fallback: determine from spell name
    const spellName = spellMeta.name.toLowerCase();
    
    if (spellName.includes('fire') || spellName.includes('flame') || spellName.includes('burn')) {
      return 'fire';
    } else if (spellName.includes('ice') || spellName.includes('cold') || spellName.includes('frost')) {
      return 'ice';
    } else if (spellName.includes('lightning') || spellName.includes('shock')) {
      return 'lightning';
    } else if (spellName.includes('thunder') || spellName.includes('sonic')) {
      return 'thunder';
    } else if (spellName.includes('acid')) {
      return 'acid';
    } else if (spellName.includes('poison')) {
      return 'poison';
    } else if (spellName.includes('necrotic') || spellName.includes('death')) {
      return 'necrotic';
    } else if (spellName.includes('radiant') || spellName.includes('holy') || spellName.includes('light')) {
      return 'radiant';
    } else if (spellName.includes('psychic') || spellName.includes('mind')) {
      return 'psychic';
    } else if (spellName.includes('force') || spellName.includes('magic')) {
      return 'force';
    }

    // Default fallback
    return 'force';
  }

  /**
   * Set effect quality
   */
  public setQuality(quality: EffectQuality): void {
    this.quality = quality;
    this.effectsSystem.setQuality(quality);
  }

  /**
   * Get active casting effects
   */
  public getActiveCasts(): CastingEffect[] {
    return Array.from(this.activeCasts.values());
  }

  /**
   * Check if entity is currently casting
   */
  public isCasting(casterId: string): boolean {
    for (const cast of this.activeCasts.values()) {
      if (cast.casterId === casterId) {
        return true;
      }
    }
    return false;
  }

  /**
   * Dispose of all effects and clean up
   */
  public dispose(): void {
    // Cancel all active casts
    for (const castId of this.activeCasts.keys()) {
      this.cancelCasting(castId);
    }
    
    // Dispose effects system
    this.effectsSystem.dispose();
  }
}
