'use client';

import { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Entity, TargetingPreviewComponent } from '@/types/ecs';
import { entities } from '@/data/sceneData';
import { spellMeta, planFromMeta, buildVisualMeshes, createSelectionRing, GROUND_Y, CASTER_HEIGHT, SPELL_ORIGIN_OFFSET, getDirectionalCastingPosition } from '@/utils/spellUtils';
import { ProfessionalSpellSystem } from '@/systems/ProfessionalSpellSystem';
import { SimpleAnimatedSpells } from '@/systems/SimpleAnimatedSpells';
import { WandIcon, WandIconStyles } from './WandIcon';

// Grid component
function Grid({ size = 20, divisions = 20 }: { size?: number; divisions?: number }) {
  const gridRef = useRef<THREE.GridHelper>(null);
  
  return (
    <gridHelper
      ref={gridRef}
      args={[size, divisions, '#444444', '#222222']}
      position={[0, GROUND_Y, 0]}
    />
  );
}

// Entity component that renders a single entity
function EntityRenderer({ 
  entity, 
  onEntityClick,
  onEntityHover,
  isTargeted = false,
  isHovered = false,
  isInRange = false,
  isAffectedByAoE = false
}: { 
  entity: Entity;
  onEntityClick?: (entityId: string) => void;
  onEntityHover?: (entityId: string | null) => void;
  isTargeted?: boolean;
  isHovered?: boolean;
  isInRange?: boolean;
  isAffectedByAoE?: boolean;
}) {
  const { scene } = useGLTF(`/models/${entity.components.render?.modelId}.glb`);
  const meshRef = useRef<THREE.Group>(null);
  const selectionRingRef = useRef<THREE.Mesh>(null);
  const targetRingRef = useRef<THREE.Mesh>(null);
  const hoverRingRef = useRef<THREE.Mesh>(null);
  const aoeRingRef = useRef<THREE.Mesh>(null);
  
  // Create selection ring if entity is selected
  const selectionRing = useMemo(() => {
    if (entity.components.selection?.selected) {
      return createSelectionRing(
        entity.components.selection.ringRadius,
        entity.components.selection.ringThickness,
        entity.components.selection.highlightColor
      );
    }
    return null;
  }, [entity.components.selection]);

  // Create targeting ring if entity is targeted
  const targetRing = useMemo(() => {
    if (isTargeted) {
      return createSelectionRing(
        (entity.components.selection?.ringRadius || 0.5) + 0.1,
        0.03,
        '#ffff00' // Yellow for targeting
      );
    }
    return null;
  }, [isTargeted, entity.components.selection?.ringRadius]);

  // Create hover ring with range indication
  const hoverRing = useMemo(() => {
    if (isHovered) {
      const color = isInRange ? '#00ff00' : '#ff0000'; // Green if in range, red if not
      return createSelectionRing(
        (entity.components.selection?.ringRadius || 0.5) + 0.15,
        0.04,
        color
      );
    }
    return null;
  }, [isHovered, isInRange, entity.components.selection?.ringRadius]);

  // Create AoE ring (yellow for entities affected by AoE spells)
  const aoeRing = useMemo(() => {
    if (isAffectedByAoE) {
      return createSelectionRing(
        (entity.components.selection?.ringRadius || 0.5) + 0.2,
        0.05,
        '#eab308' // Yellow for AoE affected
      );
    }
    return null;
  }, [isAffectedByAoE, entity.components.selection?.ringRadius]);

  // Animate rings
  useFrame((state) => {
    if (selectionRingRef.current && entity.components.selection?.selected) {
      const pulse = Math.sin(state.clock.elapsedTime * 2) * 0.1 + 0.9;
      const material = selectionRingRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = pulse;
    }
    
    if (targetRingRef.current && isTargeted) {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.3 + 0.7;
      const material = targetRingRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = pulse;
    }

    if (hoverRingRef.current && isHovered) {
      const pulse = Math.sin(state.clock.elapsedTime * 6) * 0.2 + 0.8;
      const material = hoverRingRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = pulse;
    }

    if (aoeRingRef.current && isAffectedByAoE) {
      const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.3 + 0.7;
      const material = aoeRingRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = pulse;
    }
  });

  const position = entity.components.transform?.position;
  const rotation = entity.components.transform?.rotation;
  const scale = entity.components.transform?.scale;

  const handleClick = useCallback((event: any) => {
    // Don't stop propagation for AoE spells - let global click handler work
    if (onEntityClick && isInRange) { 
      onEntityClick(entity.id);
      event.stopPropagation(); // Only stop propagation after handling entity click
    }
  }, [entity.id, onEntityClick, isInRange]);

  const handlePointerEnter = useCallback(() => {
    if (onEntityHover) {
      onEntityHover(entity.id);
    }
  }, [entity.id, onEntityHover]);

  const handlePointerLeave = useCallback(() => {
    if (onEntityHover) {
      onEntityHover(null);
    }
  }, [onEntityHover]);

  return (
    <group
      ref={meshRef}
      position={position ? [position.x, position.y, position.z] : [0, 0, 0]}
      rotation={rotation ? [rotation.x, rotation.y, rotation.z] : [0, 0, 0]}
      scale={scale ? [scale.x, scale.y, scale.z] : [1, 1, 1]}
    >
      {/* Clickable invisible box around the model for better targeting */}
      <mesh
        onClick={handleClick}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        visible={false}
      >
        <boxGeometry args={[1, 2, 1]} />
        <meshBasicMaterial />
      </mesh>
      
      <primitive object={scene.clone()} />
      
      {selectionRing && (
        <primitive
          ref={selectionRingRef}
          object={selectionRing}
          position={[0, -0.5, 0]}
        />
      )}
      
      {targetRing && (
        <primitive
          ref={targetRingRef}
          object={targetRing}
          position={[0, -0.5, 0]}
        />
      )}

      {hoverRing && (
        <primitive
          ref={hoverRingRef}
          object={hoverRing}
          position={[0, -0.5, 0]}
        />
      )}

      {aoeRing && (
        <primitive
          ref={aoeRingRef}
          object={aoeRing}
          position={[0, -0.5, 0]}
        />
      )}
    </group>
  );
}

// Targeting visualization component
function TargetingVisuals({ 
  targetingPreview,
  targetingState
}: { 
  targetingPreview: TargetingPreviewComponent | null;
  targetingState: TargetingState;
}) {
  const meshesRef = useRef<THREE.Group>(null);
  
  const visualMeshes = useMemo(() => {
    // IMMEDIATELY clear all targeting visuals when casting starts
    if (!targetingPreview || targetingState === 'casting') return [];
    
    const casterPos = new THREE.Vector3(
      targetingPreview.origin.x,
      targetingPreview.origin.y,
      targetingPreview.origin.z
    );
    const aimPos = new THREE.Vector3(
      targetingPreview.aim.x,
      targetingPreview.aim.y,
      targetingPreview.aim.z
    );
    
    const spell = spellMeta[targetingPreview.spellName];
    if (!spell) return [];
    
    const plan = planFromMeta(spell, targetingPreview.spellName);
    return buildVisualMeshes(plan, casterPos, aimPos, targetingPreview.color);
  }, [targetingPreview, targetingState]);

  // Force cleanup when casting starts
  useEffect(() => {
    if (targetingState === 'casting' && meshesRef.current) {
      // Clear all children from the group
      while (meshesRef.current.children.length > 0) {
        const child = meshesRef.current.children[0];
        meshesRef.current.remove(child);
        
        // Dispose of geometry and materials
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(mat => mat.dispose());
          } else {
            child.material?.dispose();
          }
        }
      }
    }
  }, [targetingState]);

  return (
    <group ref={meshesRef}>
      {visualMeshes.map((mesh, index) => (
        <primitive key={index} object={mesh} />
      ))}
    </group>
  );
}

// Targeting states for professional spell casting
type TargetingState = 'idle' | 'targeting' | 'confirmed' | 'casting';

// Main scene component
function Scene({ 
  selectedSpell, 
  onSpellCast,
  targetingState,
  setTargetingState,
  confirmedEntities,
  setConfirmedEntities
}: { 
  selectedSpell: string; 
  onSpellCast?: (cast: boolean) => void;
  targetingState: TargetingState;
  setTargetingState: (state: TargetingState) => void;
  confirmedEntities: string[];
  setConfirmedEntities: (entities: string[]) => void;
}) {
  const { scene, camera, gl } = useThree();
  const [mousePosition, setMousePosition] = useState<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const [targetingPreview, setTargetingPreview] = useState<TargetingPreviewComponent | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [hoveredEntity, setHoveredEntity] = useState<string | null>(null);
  const [affectedEntities, setAffectedEntities] = useState<string[]>([]);
  const [spellCast, setSpellCast] = useState<boolean>(false);
  const [confirmedTarget, setConfirmedTarget] = useState<THREE.Vector3 | null>(null);
  
  // Initialize spell systems
  const professionalSpellRef = useRef<ProfessionalSpellSystem | null>(null);
  const simpleAnimatedRef = useRef<SimpleAnimatedSpells | null>(null);
  
  useEffect(() => {
    // Only initialize on client side
    if (typeof window === 'undefined') return;
    
    if (!professionalSpellRef.current) {
      professionalSpellRef.current = new ProfessionalSpellSystem(scene);
    }
    
    if (!simpleAnimatedRef.current) {
      simpleAnimatedRef.current = new SimpleAnimatedSpells(scene);
    }
    
    return () => {
      professionalSpellRef.current?.dispose();
      simpleAnimatedRef.current?.dispose();
    };
  }, [scene]);

  // Animation loop for particle effects with professional transitions
  useFrame((state, deltaTime) => {
    if (professionalSpellRef.current) {
      // Update professional GPU effects with smooth fade-out animations
      professionalSpellRef.current.updateAnimations(deltaTime);
    }
    
    if (simpleAnimatedRef.current) {
      // Update simple but working particle animations
      simpleAnimatedRef.current.updateAnimations();
    }
  });

  // Calculate if entity is in range
  const isEntityInRange = useCallback((entityId: string): boolean => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return false;
    
    const caster = entities.find(e => e.id === 'pc_mage');
    const target = entities.find(e => e.id === entityId);
    
    if (!caster?.components.transform || !target?.components.transform) return false;
    
    // Use proper casting position for range calculations
    const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
    const casterPos = baseCasterPos.clone().add(SPELL_ORIGIN_OFFSET);
    const distance = new THREE.Vector3()
      .subVectors(
        new THREE.Vector3().copy(target.components.transform.position),
        casterPos
      ).length();
    
    const spell = spellMeta[selectedSpell];
    const maxRange = (spell.rangeFeet || 30) / 5; // Convert to units
    
    return distance <= maxRange;
  }, [selectedSpell]);

  // Calculate which entities are affected by AoE spells
  const getAffectedEntities = useCallback((hoveredEntityId: string): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // For single target spells, only the hovered entity is affected
    if (plan.targeting === 'single') {
      return [hoveredEntityId];
    }
    
    // For AoE spells, check which entities are in the area
    if (plan.targeting === 'cone') {
      return getEntitiesInCone(hoveredEntityId);
    }
    
    // Add other AoE types as needed
    return [hoveredEntityId];
  }, [selectedSpell]);

  // Helper methods for animation system
  const getElementColors = useCallback((damageType: string): string[] => {
    switch (damageType) {
      case 'fire': return ['#ff6b35', '#ff4500', '#ffa500'];
      case 'cold': return ['#3b82f6', '#87ceeb', '#b0e0e6'];
      case 'lightning': return ['#00bfff', '#87ceeb', '#ffffff']; // Electric blue-white lightning
      case 'acid': return ['#10b981', '#32cd32', '#7cfc00'];
      default: return ['#8b5cf6', '#a78bfa', '#c4b5fd'];
    }
  }, []);

  const getAnimationType = useCallback((targetingType: string): 'projectile' | 'cone' | 'sphere' | 'aura' | 'line' => {
    switch (targetingType) {
      case 'single': return 'projectile';
      case 'cone': return 'cone';
      case 'sphere': return 'sphere';
      case 'line': return 'line'; // Use proper line animation for Lightning Bolt
      default: return 'projectile';
    }
  }, []);

  const getSpellElement = useCallback((damageType: string): 'fire' | 'ice' | 'lightning' | 'acid' | 'force' => {
    switch (damageType) {
      case 'fire': return 'fire';
      case 'cold': return 'ice';
      case 'lightning': return 'lightning';
      case 'acid': return 'acid';
      default: return 'force';
    }
  }, []);

  // Check which entities are within a cone AoE
  const getEntitiesInCone = useCallback((targetEntityId: string): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const caster = entities.find(e => e.id === 'pc_mage');
    const primaryTarget = entities.find(e => e.id === targetEntityId);
    
    if (!caster?.components.transform || !primaryTarget?.components.transform) return [];
    
    const casterPos = new THREE.Vector3().copy(caster.components.transform.position);
    const targetPos = new THREE.Vector3().copy(primaryTarget.components.transform.position);
    const direction = new THREE.Vector3().subVectors(targetPos, casterPos).normalize();
    
    const affectedEntities: string[] = [];
    const spell = spellMeta[selectedSpell];
    const coneRange = (spell.aoeSizeFeet || 15) / 5; // Convert feet to units
    const coneAngle = Math.PI / 3; // 60 degrees
    
    // Check all entities (except caster) to see if they're in the cone
    entities.forEach(entity => {
      if (entity.id === 'pc_mage' || !entity.components.transform) return;
      
      const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
      const toEntity = new THREE.Vector3().subVectors(entityPos, casterPos);
      const distance = toEntity.length();
      
      // Check if entity is within cone range
      if (distance <= coneRange) {
        // Check if entity is within cone angle
        const angle = toEntity.normalize().angleTo(direction);
        if (angle <= coneAngle / 2) {
          affectedEntities.push(entity.id);
        }
      }
    });
    
    return affectedEntities;
  }, [selectedSpell]);
  
  // Handle entity hover for range indication (single target spells only)
  const handleEntityHover = useCallback((entityId: string | null) => {
    setHoveredEntity(entityId);
    
    // For single target spells, show targeting preview on hover if in range
    if (entityId && entityId !== 'pc_mage' && selectedSpell && spellMeta[selectedSpell] && isEntityInRange(entityId)) {
      const spell = spellMeta[selectedSpell];
      const plan = planFromMeta(spell, selectedSpell);
      
      // Only handle single target spells here - AoE is handled by mouse movement
      if (plan.targeting === 'single') {
        const caster = entities.find(e => e.id === 'pc_mage');
        const target = entities.find(e => e.id === entityId);
        
        if (caster?.components.transform && target?.components.transform) {
          // Use directional casting position for targeting preview
          const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
          const targetPos = new THREE.Vector3().copy(target.components.transform.position);
          const casterPos = getDirectionalCastingPosition(baseCasterPos, targetPos, 0.8);
          
          setTargetingPreview({
            type: 'targetingPreview',
            mode: plan.targeting,
            casterId: 'pc_mage',
            spellName: selectedSpell,
            origin: { x: casterPos.x, y: casterPos.y, z: casterPos.z },
            aim: target.components.transform.position,
            rangeUnits: plan.rangeUnits,
            aoeUnits: plan.aoeUnits || 0,
            color: plan.damageColor || '#6366f1',
            opacity: 0.25,
            showValid: true,
          });
        }
      }
    }
    // Note: AoE targeting and affected entities are now handled by mouse movement
  }, [selectedSpell, isEntityInRange, selectedTarget]);
  
  // Execute confirmed spell cast
  const executeCast = useCallback(() => {
    if (!selectedSpell || !spellMeta[selectedSpell] || !professionalSpellRef.current || !confirmedTarget) return;
    
    // IMMEDIATELY clear targeting preview to remove large static squares
    setTargetingPreview(null);
    
    setTargetingState('casting');
    setSpellCast(true);
    onSpellCast?.(true);
    
    const caster = entities.find(e => e.id === 'pc_mage');
    if (!caster?.components.transform) return;
    
    // Use directional casting position (starts in front of caster, facing target)
    const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
    const casterPos = getDirectionalCastingPosition(baseCasterPos, confirmedTarget, 0.8);
    const direction = new THREE.Vector3().subVectors(confirmedTarget, casterPos).normalize();
    
    // Use ONLY Simple Animated System for clean visual effects (Professional System creates massive particles)
    if (simpleAnimatedRef.current) {
      const spell = spellMeta[selectedSpell];
      
      // Use Simple Animated System for targeting logic (no massive particles)
      const affectedEntities: string[] = []; // Calculate affected entities here if needed
      
      // Add caster aura first
      const auraConfig = {
        type: 'aura' as const,
        element: getSpellElement(spell.damageType),
        startPosition: casterPos,
        particleCount: 50,
        lifetime: 0.8, // Shorter caster aura
        speed: 2.0
      };
      
      console.log(`🔮 Caster aura element: ${auraConfig.element} for spell ${selectedSpell}`);
      const auraEffectId = simpleAnimatedRef.current.createSpell(auraConfig);
      
      // Then add main spell effect after slight delay
      setTimeout(() => {
        if (simpleAnimatedRef.current) {
          const mainConfig = {
            type: getAnimationType(spell.targetingType),
            element: getSpellElement(spell.damageType),
            startPosition: casterPos,
            endPosition: confirmedTarget,
            direction: direction,
            particleCount: spell.targetingType === 'line' ? 400 : 200, // More particles for lightning
            lifetime: 1.2, // Shorter main spell effect
            speed: 15.0
          };
          
          console.log(`⚡ Main spell element: ${mainConfig.element}, type: ${mainConfig.type} for spell ${selectedSpell}`);
          const mainEffectId = simpleAnimatedRef.current.createSpell(mainConfig);
          
          console.log(`${selectedSpell} cast with clean animations:`, {
            auraEffectId,
            mainEffectId,
            affectedEntities
          });
        }
      }, 300); // Quick start for main effect after caster aura
      
      // Update confirmed entities with calculated targets
      setConfirmedEntities(affectedEntities);
    }
    
    // Professional spell casting complete with enhanced visual feedback
    
    // Damage will be handled by game logic
    
    // Reset targeting state with professional timing (longer to see fade-out)
    setTimeout(() => {
      setSpellCast(false);
      setTargetingState('idle');
      setSelectedTarget(null);
      setConfirmedTarget(null);
      setConfirmedEntities([]);
      setTargetingPreview(null);
      setAffectedEntities([]);
      onSpellCast?.(false);
    }, 2000); // Shortened to 2s for snappier spell casting
    }, [selectedSpell, confirmedTarget, confirmedEntities, onSpellCast, setTargetingState, setConfirmedEntities, getAnimationType, getSpellElement]);

  // Handle entity clicks for targeting confirmation
  const handleEntityClick = useCallback((entityId: string) => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return;
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // Single target spells: Target then confirm
    if (plan.targeting === 'single' && entityId !== 'pc_mage' && isEntityInRange(entityId)) {
      if (targetingState === 'idle') {
        // First click: Target selection
        setSelectedTarget(entityId);
        setTargetingState('confirmed');
        const target = entities.find(e => e.id === entityId);
        if (target?.components.transform) {
          setConfirmedTarget(new THREE.Vector3().copy(target.components.transform.position));
          setConfirmedEntities([entityId]);
        }
        
        // Clear targeting preview on confirm to reduce visual clutter
        setTargetingPreview(null);
        
      } else if (targetingState === 'confirmed' && selectedTarget === entityId) {
        // Second click on same target: Cast spell
        executeCast();
      }
    }
  }, [selectedSpell, isEntityInRange, targetingState, selectedTarget, executeCast]);

  // Cancel targeting
  const cancelTargeting = useCallback(() => {
    setTargetingState('idle');
    setSelectedTarget(null);
    setConfirmedTarget(null);
    setConfirmedEntities([]);
    setTargetingPreview(null);
    setAffectedEntities([]);
  }, [setTargetingState, setConfirmedEntities]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        cancelTargeting();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [cancelTargeting]);


  // Check which entities are within a sphere AoE based on mouse position
  const getEntitiesInSphereFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const affectedEntities: string[] = [];
    const spell = spellMeta[selectedSpell];
    const sphereRadius = (spell.aoeSizeFeet || 5) / 5; // Convert feet to units
    
    // Get caster position for range check
    const caster = entities.find(e => e.id === 'pc_mage');
    if (!caster?.components.transform) return [];
    
    // Use proper casting position for range calculations
    const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
    const casterPos = baseCasterPos.clone().add(SPELL_ORIGIN_OFFSET);
    const rangeUnits = (spell.rangeFeet || 60) / 5; // Convert feet to units
    
    // Check if target position is within casting range
    const distanceToTarget = casterPos.distanceTo(mousePos);
    if (distanceToTarget > rangeUnits) {
      return []; // Target position is out of range
    }
    
    // Check all entities to see if they're within the sphere radius
    entities.forEach(entity => {
      if (entity.id === 'pc_mage' || !entity.components.transform) return;
      
      const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
      const distance = entityPos.distanceTo(mousePos);
      
      // Check if entity is within sphere radius
      if (distance <= sphereRadius) {
        affectedEntities.push(entity.id);
      }
    });
    
    console.log(`🎯 Acid Splash targeting: ${affectedEntities.length} entities in range at distance ${distanceToTarget.toFixed(1)}/${rangeUnits}`);
    return affectedEntities;
  }, [selectedSpell]);

  // Check which entities are within a cone AoE based on mouse position
  const getEntitiesInConeFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const caster = entities.find(e => e.id === 'pc_mage');
    
    if (!caster?.components.transform) return [];
    
    // Use proper casting position (chest/hand level, not feet) for cone calculations
    const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
    const casterPos = baseCasterPos.clone().add(SPELL_ORIGIN_OFFSET);
    const direction = new THREE.Vector3().subVectors(mousePos, casterPos).normalize();
    
    const affectedEntities: string[] = [];
    const spell = spellMeta[selectedSpell];
    const coneRange = (spell.aoeSizeFeet || 15) / 5; // Convert feet to units
    const coneAngle = Math.PI / 3; // 60 degrees
    
    // Check all entities (except caster) to see if they're in the cone
    entities.forEach(entity => {
      if (entity.id === 'pc_mage' || !entity.components.transform) return;
      
      const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
      const toEntity = new THREE.Vector3().subVectors(entityPos, casterPos);
      const distance = toEntity.length();
      
      // Check if entity is within cone range
      if (distance <= coneRange) {
        // Check if entity is within cone angle
        const angle = toEntity.normalize().angleTo(direction);
        if (angle <= coneAngle / 2) {
          affectedEntities.push(entity.id);
        }
      }
    });
    
    return affectedEntities;
  }, [selectedSpell]);

  // Check which entities are within a line AoE based on mouse position (Lightning Bolt)
  const getEntitiesInLineFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const caster = entities.find(e => e.id === 'pc_mage');
    
    if (!caster?.components.transform) return [];
    
    // Use proper casting position (chest/hand level, not feet) for line calculations
    const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
    const casterPos = baseCasterPos.clone().add(SPELL_ORIGIN_OFFSET);
    const direction = new THREE.Vector3().subVectors(mousePos, casterPos).normalize();
    
    const affectedEntities: string[] = [];
    const spell = spellMeta[selectedSpell];
    const lineRange = (spell.rangeFeet || 100) / 5; // Convert feet to units (100 feet = 20 units)
    const lineWidth = 1.0; // 5 feet = 1 unit width
    
    // Calculate actual end point of the line
    const actualEnd = casterPos.clone().add(direction.multiplyScalar(lineRange));
    
    // Check all entities (except caster) to see if they're in the line
    entities.forEach(entity => {
      if (entity.id === 'pc_mage' || !entity.components.transform) return;
      
      const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
      
      // Calculate distance from entity to line using point-to-line distance formula
      const distanceToLine = getDistanceFromPointToLine(entityPos, casterPos, actualEnd);
      
      // Check if entity is within line width and within line segment bounds
      if (distanceToLine <= lineWidth / 2 && isPointOnLineSegment(entityPos, casterPos, actualEnd)) {
        affectedEntities.push(entity.id);
      }
    });
    
    console.log(`⚡ Lightning Bolt targeting: ${affectedEntities.length} entities in line (range: ${lineRange} units, width: ${lineWidth} units)`);
    return affectedEntities;
  }, [selectedSpell]);

  // Helper function to calculate distance from point to line segment
  const getDistanceFromPointToLine = useCallback((point: THREE.Vector3, lineStart: THREE.Vector3, lineEnd: THREE.Vector3): number => {
    const lineVec = new THREE.Vector3().subVectors(lineEnd, lineStart);
    const pointVec = new THREE.Vector3().subVectors(point, lineStart);
    
    const lineLengthSquared = lineVec.dot(lineVec);
    if (lineLengthSquared === 0) return point.distanceTo(lineStart);
    
    // Project point onto line
    const t = Math.max(0, Math.min(1, pointVec.dot(lineVec) / lineLengthSquared));
    const projection = lineStart.clone().add(lineVec.multiplyScalar(t));
    
    return point.distanceTo(projection);
  }, []);

  // Helper function to check if point is within line segment bounds
  const isPointOnLineSegment = useCallback((point: THREE.Vector3, lineStart: THREE.Vector3, lineEnd: THREE.Vector3): boolean => {
    const lineVec = new THREE.Vector3().subVectors(lineEnd, lineStart);
    const pointVec = new THREE.Vector3().subVectors(point, lineStart);
    
    const lineLengthSquared = lineVec.dot(lineVec);
    if (lineLengthSquared === 0) return false;
    
    const t = pointVec.dot(lineVec) / lineLengthSquared;
    return t >= 0 && t <= 1;
  }, []);

  // Handle ground clicks for AoE targeting confirmation
  const handleGroundClick = useCallback((clickPosition: THREE.Vector3) => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return;
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // AoE spells: Target then confirm
    if (plan.targeting === 'cone' || plan.targeting === 'sphere' || plan.targeting === 'line') {
      if (targetingState === 'idle') {
        // First click: Target selection
        setConfirmedTarget(clickPosition.clone());
        setTargetingState('confirmed');
        
        // Calculate affected entities at confirmation time
        let affected: string[] = [];
        if (plan.targeting === 'sphere') {
          affected = getEntitiesInSphereFromMousePos(clickPosition);
        } else if (plan.targeting === 'cone') {
          affected = getEntitiesInConeFromMousePos(clickPosition);
        } else if (plan.targeting === 'line') {
          affected = getEntitiesInLineFromMousePos(clickPosition);
        }
        setConfirmedEntities(affected);
        
        console.log(`⚡ Lightning Bolt cast confirmed: ${affected.length} entities will be hit`);
        
        // Clear targeting preview on confirm to reduce visual clutter
        setTargetingPreview(null);
        
      } else if (targetingState === 'confirmed') {
        // Second click: Cast spell
        executeCast();
      }
    }
  }, [selectedSpell, targetingState, getEntitiesInSphereFromMousePos, getEntitiesInConeFromMousePos, executeCast]);


  // Calculate affected entities based on mouse position using Professional System
  const getAffectedEntitiesFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell] || !professionalSpellRef.current) return [];
    
    const spell = spellMeta[selectedSpell];
    const caster = entities.find(e => e.id === 'pc_mage');
    if (!caster?.components.transform) return [];
    
    // Use base position for Professional System (it adds offset internally)
    const casterPos = new THREE.Vector3().copy(caster.components.transform.position);
    
    // Use Professional System for targeting preview (without creating effects)
    const result = professionalSpellRef.current.castSpell(
      selectedSpell,
      spell,
      casterPos,
      mousePos,
      entities
    );
    
    // Remove the preview effect immediately
    professionalSpellRef.current.removeEffect(result.effectId);
    
    return result.affectedEntities;
  }, [selectedSpell, entities]);

  // Handle mouse movement for targeting
  const handlePointerMove = useCallback((event: any) => {
    // Only show mouse targeting if no entity is selected
    if (selectedTarget) return;
    
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    
    // Convert mouse position to normalized device coordinates
    mouse.x = (event.clientX / gl.domElement.clientWidth) * 2 - 1;
    mouse.y = -(event.clientY / gl.domElement.clientHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    
    // Create a ground plane for intersection
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y);
    const intersection = new THREE.Vector3();
    raycaster.ray.intersectPlane(groundPlane, intersection);
    
    if (intersection) {
      setMousePosition(intersection);
      
      // For AoE spells, calculate affected entities based on mouse position
      if (selectedSpell && spellMeta[selectedSpell]) {
        const spell = spellMeta[selectedSpell];
        const plan = planFromMeta(spell, selectedSpell);
        
        // Update affected entities for AoE spells
        if (plan.targeting === 'cone') {
          const affected = getAffectedEntitiesFromMousePos(intersection);
          setAffectedEntities(affected);
        } else if (plan.targeting === 'sphere') {
          const affected = getEntitiesInSphereFromMousePos(intersection);
          setAffectedEntities(affected);
        } else if (plan.targeting === 'line') {
          const affected = getEntitiesInLineFromMousePos(intersection);
          setAffectedEntities(affected);
        } else {
          setAffectedEntities([]);
        }
      }
      
      // Update targeting preview if a spell is selected
      if (selectedSpell && spellMeta[selectedSpell]) {
        const caster = entities.find(e => e.id === 'pc_mage');
        if (caster?.components.transform) {
          const spell = spellMeta[selectedSpell];
          const plan = planFromMeta(spell, selectedSpell);
          
          // Use directional casting position for targeting preview
          const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
          const casterPos = getDirectionalCastingPosition(baseCasterPos, intersection, 0.8);
          
          setTargetingPreview({
            type: 'targetingPreview',
            mode: plan.targeting,
            casterId: 'pc_mage',
            spellName: selectedSpell,
            origin: { x: casterPos.x, y: casterPos.y, z: casterPos.z },
            aim: { x: intersection.x, y: intersection.y, z: intersection.z },
            rangeUnits: plan.rangeUnits,
            aoeUnits: plan.aoeUnits || 0,
            color: plan.damageColor || '#6366f1',
            opacity: 0.25,
            showValid: true,
          });
        }
      }
    }
  }, [camera, gl, selectedSpell, selectedTarget, getAffectedEntitiesFromMousePos]);

  // SIMPLIFIED: Direct spell casting on any click - NO DELAYS, NO STATES
  const handleGlobalClick = useCallback((event: MouseEvent) => {
    if (!selectedSpell || !spellMeta[selectedSpell] || !simpleAnimatedRef.current) return;
    
    // Check if click is within the canvas bounds
    const rect = gl.domElement.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) {
      return; // Click outside canvas, ignore
    }
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // GENERIC: Handle ALL spell types with single click - no special cases
    const canCast = (plan.targeting === 'single') || 
                   (plan.targeting === 'cone' && affectedEntities.length > 0) || 
                   (plan.targeting === 'line' && affectedEntities.length > 0) ||
                   (plan.targeting === 'sphere');
    
    if (canCast) {
      // Get the click position in world coordinates
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();
      
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      
      raycaster.setFromCamera(mouse, camera);
      
      // Raycast against the ground plane
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y);
      const clickPosition = new THREE.Vector3();
      raycaster.ray.intersectPlane(groundPlane, clickPosition);
      
      if (clickPosition) {
        console.log(`🎯 INSTANT CAST: ${selectedSpell} at position:`, clickPosition);
        
        // INSTANT CASTING - No delays, no states, just fire immediately
        executeCastNow(clickPosition);
      }
    }
  }, [selectedSpell, affectedEntities, camera, gl]);

  // INSTANT CAST - No delays, no targeting states, just fire the spell NOW
  const executeCastNow = useCallback((clickPosition: THREE.Vector3) => {
    if (!selectedSpell || !spellMeta[selectedSpell] || !simpleAnimatedRef.current) return;

    console.log(`🚀 FIRING ${selectedSpell} IMMEDIATELY at:`, clickPosition);
    
    // IMMEDIATELY clear any previews and set casting state
    setTargetingPreview(null);
    setTargetingState('casting');
    setSpellCast(true);
    onSpellCast?.(true);
    
    const caster = entities.find(e => e.id === 'pc_mage');
    if (!caster?.components.transform) return;
    
    // Use directional casting position (starts in front of caster, facing target)
    const baseCasterPos = new THREE.Vector3().copy(caster.components.transform.position);
    const casterPos = getDirectionalCastingPosition(baseCasterPos, clickPosition, 0.8);
    const direction = new THREE.Vector3().subVectors(clickPosition, casterPos).normalize();
    const spell = spellMeta[selectedSpell];
    
    // Calculate affected entities based on current mouse position
    let currentAffected: string[] = [];
    const plan = planFromMeta(spell, selectedSpell);
    
    if (plan.targeting === 'cone') {
      currentAffected = getEntitiesInConeFromMousePos(clickPosition);
    } else if (plan.targeting === 'line') {
      currentAffected = getEntitiesInLineFromMousePos(clickPosition);
    } else if (plan.targeting === 'sphere') {
      currentAffected = getEntitiesInSphereFromMousePos(clickPosition);
    }
    
    console.log(`⚡ ${selectedSpell} will hit ${currentAffected.length} entities:`, currentAffected);
    setConfirmedEntities(currentAffected);
    
    // Fire caster aura immediately
    const auraConfig = {
      type: 'aura' as const,
      element: getSpellElement(spell.damageType),
      startPosition: casterPos,
      particleCount: 50,
      lifetime: 0.8,
      speed: 2.0
    };
    
    console.log(`🔮 Caster aura element: ${auraConfig.element} for spell ${selectedSpell}`);
    const auraEffectId = simpleAnimatedRef.current.createSpell(auraConfig);
    
    // Fire main spell effect with minimal delay
    setTimeout(() => {
      if (simpleAnimatedRef.current) {
        const mainConfig = {
          type: getAnimationType(spell.targetingType),
          element: getSpellElement(spell.damageType),
          startPosition: casterPos,
          endPosition: clickPosition,
          direction: direction,
          particleCount: spell.targetingType === 'line' ? 400 : 200,
          lifetime: 1.2,
          speed: 15.0
        };
        
        console.log(`⚡ Main spell element: ${mainConfig.element}, type: ${mainConfig.type} for spell ${selectedSpell}`);
        const mainEffectId = simpleAnimatedRef.current.createSpell(mainConfig);
        
        console.log(`${selectedSpell} cast with instant animations:`, {
          auraEffectId,
          mainEffectId,
          affectedEntities: currentAffected
        });
      }
    }, 300);
    
    // Quick reset - much shorter than before
    setTimeout(() => {
      setSpellCast(false);
      setTargetingState('idle');
      setSelectedTarget(null);
      setConfirmedTarget(null);
      setConfirmedEntities([]);
      setTargetingPreview(null);
      setAffectedEntities([]);
      onSpellCast?.(false);
    }, 2000);
    
  }, [selectedSpell, getEntitiesInConeFromMousePos, getEntitiesInLineFromMousePos, getEntitiesInSphereFromMousePos, getSpellElement, getAnimationType, onSpellCast, setTargetingState, setConfirmedEntities]);

  // Add global click listener for ALL spells - UNIVERSAL SYSTEM
  useEffect(() => {
    if (selectedSpell && spellMeta[selectedSpell]) {
      document.addEventListener('click', handleGlobalClick);
      console.log(`🎯 Global click listener added for ${selectedSpell} (ALL SPELLS)`);
      
      return () => {
        document.removeEventListener('click', handleGlobalClick);
        console.log(`🎯 Global click listener removed for ${selectedSpell}`);
      };
    }
  }, [selectedSpell, handleGlobalClick]);

  // Clear target selection when spell changes
  useEffect(() => {
    setSelectedTarget(null);
    setTargetingPreview(null);
    setAffectedEntities([]);
  }, [selectedSpell]);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      
      {/* Grid */}
      <Grid size={20} divisions={20} />
      
      {/* Entities */}
      {entities.map((entity) => (
        <EntityRenderer 
          key={entity.id} 
          entity={entity} 
          onEntityClick={handleEntityClick}
          onEntityHover={handleEntityHover}
          isTargeted={selectedTarget === entity.id}
          isHovered={hoveredEntity === entity.id}
          isInRange={entity.id !== 'pc_mage' ? isEntityInRange(entity.id) : false}
          isAffectedByAoE={affectedEntities.includes(entity.id)}
        />
      ))}
      
      {/* Targeting visuals */}
      <TargetingVisuals targetingPreview={targetingPreview} targetingState={targetingState} />
      
      {/* Mouse position indicator - only show when not targeting an entity */}
      {!selectedTarget && (
        <mesh position={[mousePosition.x, GROUND_Y + 0.01, mousePosition.z]}>
          <cylinderGeometry args={[0.1, 0.1, 0.02, 16]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
        </mesh>
      )}
      
      {/* Controls */}
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={5}
        maxDistance={30}
        maxPolarAngle={Math.PI / 2.2}
      />
      <mesh onPointerMove={handlePointerMove} visible={false}>
        <planeGeometry args={[100, 100]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      
      {/* Invisible plane for mouse movement tracking only */}
      <mesh
        position={[0, GROUND_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        onPointerMove={handlePointerMove}
      >
        <planeGeometry args={[100, 100]} />
        <meshBasicMaterial />
      </mesh>
    </>
  );
}

// UI Controls component
function SpellControls({ 
  selectedSpell, 
  onSpellChange 
}: { 
  selectedSpell: string; 
  onSpellChange: (spell: string) => void;
}) {
  const availableSpells = Object.keys(spellMeta);
  
  const getSpellTypeIndicator = (spell: string) => {
    const meta = spellMeta[spell];
    if (meta.targetingType === 'single') return 'ST';
    if (meta.targetingType === 'cone') return 'CONE';
    if (meta.targetingType === 'sphere') return 'AOE';
    return 'SPELL';
  };
  
  const getSpellColor = (spell: string) => {
    const meta = spellMeta[spell];
    switch (meta.damageType) {
      case 'fire': return 'text-orange-400';
      case 'cold': return 'text-blue-400';
      case 'acid': return 'text-green-400';
      default: return 'text-purple-400';
    }
  };
  
  return (
    <div className="absolute top-4 left-4 bg-black/90 p-5 rounded-xl text-white border border-gray-700 min-w-[280px]">
      <div className="flex items-center gap-2 mb-4">
        <WandIcon size={24} isReady={true} />
        <h3 className="text-xl font-bold text-yellow-400">Spells</h3>
      </div>
      
      <div className="space-y-2">
        {availableSpells.map((spell) => (
          <button
            key={spell}
            onClick={() => onSpellChange(spell)}
            className={`group w-full text-left p-3 rounded-lg transition-all duration-200 border ${
              selectedSpell === spell
                ? 'bg-blue-600/80 border-blue-400 text-white shadow-lg shadow-blue-500/25'
                : 'bg-gray-800/50 border-gray-600 hover:bg-gray-700/70 hover:border-gray-500 text-gray-200'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <div className="text-xs font-mono text-gray-400 mb-1">
                  {getSpellTypeIndicator(spell)}
                </div>
                <WandIcon 
                  size={20} 
                  isReady={selectedSpell === spell} 
                  className={selectedSpell === spell ? 'text-yellow-400' : 'text-gray-500'}
                />
              </div>
              <div className="flex-1">
                <div className="font-semibold">{spell}</div>
                <div className="flex items-center gap-4 text-xs text-gray-400 mt-1">
                  <span className={getSpellColor(spell)}>
                    {spellMeta[spell].damageType?.toUpperCase()}
                  </span>
                  <span>{spellMeta[spell].rangeFeet}ft</span>
                  {spellMeta[spell].aoeSizeFeet && (
                    <span>AoE {spellMeta[spell].aoeSizeFeet}ft</span>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
      
      {selectedSpell && spellMeta[selectedSpell] && (
        <div className="mt-4 p-3 bg-gray-800 rounded">
          <h4 className="font-semibold">{selectedSpell}</h4>
          <p className="text-sm text-gray-300">
            Type: {spellMeta[selectedSpell].targetingType}
          </p>
          <p className="text-sm text-gray-300">
            Range: {spellMeta[selectedSpell].rangeFeet} ft
          </p>
          {spellMeta[selectedSpell].aoeSizeFeet && (
            <p className="text-sm text-gray-300">
              AoE: {spellMeta[selectedSpell].aoeSizeFeet} ft
            </p>
          )}
          <p className="text-sm text-gray-300">
            Damage: {spellMeta[selectedSpell].damageDice} {spellMeta[selectedSpell].damageType}
          </p>
        </div>
      )}
    </div>
  );
}

// Main SpellScene component
export default function SpellScene() {
  const [selectedSpell, setSelectedSpell] = useState<string>('Fire Bolt');
  const [sceneKey, setSceneKey] = useState(0);
  const [spellCast, setSpellCast] = useState<boolean>(false);
  const [targetingState, setTargetingState] = useState<TargetingState>('idle');
  const [confirmedEntities, setConfirmedEntities] = useState<string[]>([]);
  
  const handleSpellChange = useCallback((spell: string) => {
    setSelectedSpell(spell);
    // Reset targeting state when changing spells
    setTargetingState('idle');
    setConfirmedEntities([]);
    // Force scene re-render to clear targeting state
    setSceneKey(prev => prev + 1);
  }, []);
  
  return (
    <div className="w-full h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-black relative">
      <WandIconStyles />
      <Canvas
        camera={{ position: [8, 8, 8], fov: 75 }}
        shadows
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        <Scene 
          key={sceneKey} 
          selectedSpell={selectedSpell} 
          onSpellCast={setSpellCast}
          targetingState={targetingState}
          setTargetingState={setTargetingState}
          confirmedEntities={confirmedEntities}
          setConfirmedEntities={setConfirmedEntities}
        />
      </Canvas>
      
      <SpellControls 
        selectedSpell={selectedSpell}
        onSpellChange={handleSpellChange}
      />
      
      {/* Targeting Status Indicator */}
      <div className="absolute top-4 right-4 bg-black/90 p-4 rounded-xl border border-gray-700">
        <div className="flex items-center gap-3">
          <WandIcon 
            size={32} 
            isReady={targetingState === 'idle'} 
            isCasting={targetingState === 'casting'}
          />
          <div>
            <div className="text-white font-semibold">
              {targetingState === 'idle' && 'Ready'}
              {targetingState === 'targeting' && 'Targeting...'}
              {targetingState === 'confirmed' && 'Target Confirmed'}
              {targetingState === 'casting' && 'Casting...'}
            </div>
            <div className="text-sm text-gray-400">
              {selectedSpell}
            </div>
          </div>
        </div>
        
        {targetingState === 'confirmed' && (
          <div className="mt-2 p-2 bg-yellow-900/30 rounded border border-yellow-600">
            <div className="text-xs text-yellow-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                Click to cast ({confirmedEntities.length} targets)
              </div>
              <div className="text-gray-400">ESC to cancel</div>
            </div>
          </div>
        )}
        
        {targetingState === 'casting' && (
          <div className="mt-2 w-full bg-gray-700 rounded-full h-2 overflow-hidden">
            <div className="bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 h-2 rounded-full animate-pulse shadow-lg shadow-yellow-400/50" style={{width: '100%'}}></div>
          </div>
        )}
      </div>
      
    </div>
  );
}
