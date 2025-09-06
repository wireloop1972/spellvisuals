'use client';

import { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Entity, TargetingPreviewComponent } from '@/types/ecs';
import { entities } from '@/data/sceneData';
import { spellMeta, planFromMeta, buildVisualMeshes, createSelectionRing, GROUND_Y } from '@/utils/spellUtils';
import { SpellEffectManager } from '@/systems/SpellEffectManager';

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
    event.stopPropagation();
    if (onEntityClick && isInRange) { // Only allow click if in range
      onEntityClick(entity.id);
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
  targetingPreview 
}: { 
  targetingPreview: TargetingPreviewComponent | null 
}) {
  const meshesRef = useRef<THREE.Group>(null);
  
  const visualMeshes = useMemo(() => {
    if (!targetingPreview) return [];
    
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
  }, [targetingPreview]);

  return (
    <group ref={meshesRef}>
      {visualMeshes.map((mesh, index) => (
        <primitive key={index} object={mesh} />
      ))}
    </group>
  );
}

// Main scene component
function Scene({ selectedSpell, onSpellCast }: { selectedSpell: string; onSpellCast?: (cast: boolean) => void }) {
  const { scene, camera, gl } = useThree();
  const [mousePosition, setMousePosition] = useState<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const [targetingPreview, setTargetingPreview] = useState<TargetingPreviewComponent | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [hoveredEntity, setHoveredEntity] = useState<string | null>(null);
  const [affectedEntities, setAffectedEntities] = useState<string[]>([]);
  const [spellCast, setSpellCast] = useState<boolean>(false);
  
  // Initialize spell effect manager
  const effectManagerRef = useRef<SpellEffectManager | null>(null);
  
  useEffect(() => {
    if (!effectManagerRef.current) {
      effectManagerRef.current = new SpellEffectManager(scene, 'medium');
    }
    
    return () => {
      effectManagerRef.current?.dispose();
    };
  }, [scene]);

  // Animation loop for particle effects
  useFrame(() => {
    if (effectManagerRef.current) {
      // Update particle animations
      effectManagerRef.current.effectsSystem.updateAnimations();
    }
  });

  // Calculate if entity is in range
  const isEntityInRange = useCallback((entityId: string): boolean => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return false;
    
    const caster = entities.find(e => e.id === 'pc_mage');
    const target = entities.find(e => e.id === entityId);
    
    if (!caster?.components.transform || !target?.components.transform) return false;
    
    const distance = new THREE.Vector3()
      .subVectors(
        new THREE.Vector3().copy(target.components.transform.position),
        new THREE.Vector3().copy(caster.components.transform.position)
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
          setTargetingPreview({
            type: 'targetingPreview',
            mode: plan.targeting,
            casterId: 'pc_mage',
            spellName: selectedSpell,
            origin: caster.components.transform.position,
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
  
  // Handle entity clicks for spell casting (single target spells only)
  const handleEntityClick = useCallback((entityId: string) => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return;
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // Only handle single target spells via entity clicks
    if (plan.targeting === 'single' && entityId !== 'pc_mage' && isEntityInRange(entityId) && effectManagerRef.current) {
      setSelectedTarget(entityId);
      setSpellCast(true);
      onSpellCast?.(true);
      
      // Get positions for spell casting
      const caster = entities.find(e => e.id === 'pc_mage');
      const target = entities.find(e => e.id === entityId);
      
      if (caster?.components.transform && target?.components.transform && selectedSpell && spellMeta[selectedSpell]) {
        const casterPos = new THREE.Vector3().copy(caster.components.transform.position);
        const targetPos = new THREE.Vector3().copy(target.components.transform.position);
        const direction = new THREE.Vector3().subVectors(targetPos, casterPos).normalize();
        
        // Start casting with full effects
        const castId = effectManagerRef.current.startCasting(
          'pc_mage',
          selectedSpell,
          spellMeta[selectedSpell],
          casterPos,
          targetPos,
          direction
        );
        
        // Show damage after spell effect completes (single target only)
        setTimeout(() => {
          if (effectManagerRef.current) {
            // Calculate damage (simple random for demo)
            const baseDamage = Math.floor(Math.random() * 8) + 1; // 1d8
            effectManagerRef.current.showDamage(baseDamage, targetPos, 'damage');
          }
        }, 1500); // Show damage after spell travel time
      }
      
      // Show cast effect briefly
      setTimeout(() => {
        setSpellCast(false);
        setSelectedTarget(null);
        setTargetingPreview(null);
        setAffectedEntities([]);
        onSpellCast?.(false);
      }, 3000); // Extended to show full effect
      
      console.log(`🔥 Casting ${selectedSpell} on ${entityId}!`);
    }
  }, [selectedSpell, isEntityInRange, onSpellCast, getAffectedEntities]);

  // Handle ground clicks for AoE spell casting
  const handleGroundClick = useCallback((clickPosition: THREE.Vector3) => {
    if (!selectedSpell || !spellMeta[selectedSpell] || !effectManagerRef.current) return;
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // Only handle AoE spells and only if there are affected entities
    if ((plan.targeting === 'cone' || plan.targeting === 'sphere') && affectedEntities.length > 0) {
      setSpellCast(true);
      onSpellCast?.(true);
      
      // Get caster position
      const caster = entities.find(e => e.id === 'pc_mage');
      if (!caster?.components.transform) return;
      
      const casterPos = new THREE.Vector3().copy(caster.components.transform.position);
      const direction = new THREE.Vector3().subVectors(clickPosition, casterPos).normalize();
      
      // Start casting with full effects
      const castId = effectManagerRef.current.startCasting(
        'pc_mage',
        selectedSpell,
        spellMeta[selectedSpell],
        casterPos,
        clickPosition,
        direction
      );
      
      // Show damage after spell effect completes for all affected entities
      setTimeout(() => {
        if (effectManagerRef.current) {
          // Show damage for each affected entity
          affectedEntities.forEach((affectedId, index) => {
            const affectedEntity = entities.find(e => e.id === affectedId);
            if (affectedEntity?.components.transform) {
              const affectedPos = new THREE.Vector3().copy(affectedEntity.components.transform.position);
              
              // Calculate damage based on spell
              let baseDamage;
              if (selectedSpell === 'Cone of Cold') {
                baseDamage = Math.floor(Math.random() * 8) + 1; // 1d8 (simplified from 8d8)
              } else if (selectedSpell === 'Acid Splash') {
                baseDamage = Math.floor(Math.random() * 6) + 1; // 1d6
              } else {
                baseDamage = Math.floor(Math.random() * 8) + 1; // Default 1d8
              }
              
              // Stagger damage display slightly for multiple targets
              setTimeout(() => {
                effectManagerRef.current?.showDamage(baseDamage, affectedPos, 'damage');
                
                // Show saving throw for AoE spells (demo)
                if (selectedSpell === 'Burning Hands' || selectedSpell === 'Cone of Cold' || selectedSpell === 'Acid Splash') {
                  setTimeout(() => {
                    const saveSuccess = Math.random() > 0.5;
                    effectManagerRef.current?.showSavingThrow(saveSuccess, affectedPos);
                  }, 500);
                }
              }, index * 200); // Stagger by 200ms per target
            }
          });
        }
      }, 1500); // Show damage after spell travel time
      
      // Show cast effect briefly
      setTimeout(() => {
        setSpellCast(false);
        setSelectedTarget(null);
        setTargetingPreview(null);
        setAffectedEntities([]);
        onSpellCast?.(false);
      }, 3000);
      
      console.log(`🔥 Casting ${selectedSpell} AoE spell affecting ${affectedEntities.length} entities!`);
    }
  }, [selectedSpell, affectedEntities, onSpellCast]);

  // Calculate affected entities based on mouse position (for AoE spells)
  const getAffectedEntitiesFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // For single target spells, no auto-targeting from mouse position
    if (plan.targeting === 'single') {
      return [];
    }
    
    // For AoE spells, check which entities are in the area
    if (plan.targeting === 'cone') {
      return getEntitiesInConeFromMousePos(mousePos);
    } else if (plan.targeting === 'sphere') {
      return getEntitiesInSphereFromMousePos(mousePos);
    }
    
    // Add other AoE types as needed
    return [];
  }, [selectedSpell]);

  // Check which entities are within a cone AoE based on mouse position
  const getEntitiesInConeFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const caster = entities.find(e => e.id === 'pc_mage');
    
    if (!caster?.components.transform) return [];
    
    const casterPos = new THREE.Vector3().copy(caster.components.transform.position);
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

  // Check which entities are within a sphere AoE based on mouse position
  const getEntitiesInSphereFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return [];
    
    const affectedEntities: string[] = [];
    const spell = spellMeta[selectedSpell];
    const sphereRadius = (spell.aoeSizeFeet || 5) / 5; // Convert feet to units
    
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
    
    return affectedEntities;
  }, [selectedSpell]);
  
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
          
          setTargetingPreview({
            type: 'targetingPreview',
            mode: plan.targeting,
            casterId: 'pc_mage',
            spellName: selectedSpell,
            origin: caster.components.transform.position,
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

  // Handle ground plane clicks
  const handleGroundPointerClick = useCallback((event: any) => {
    if (!selectedSpell || !spellMeta[selectedSpell]) return;
    
    const spell = spellMeta[selectedSpell];
    const plan = planFromMeta(spell, selectedSpell);
    
    // Only handle AoE spells when there are affected entities
    if ((plan.targeting === 'cone' || plan.targeting === 'sphere') && affectedEntities.length > 0) {
      event.stopPropagation();
      
      // Get the click position in world coordinates
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();
      
      mouse.x = (event.clientX / gl.domElement.clientWidth) * 2 - 1;
      mouse.y = -(event.clientY / gl.domElement.clientHeight) * 2 + 1;
      
      raycaster.setFromCamera(mouse, camera);
      
      // Raycast against the ground plane
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y);
      const clickPosition = new THREE.Vector3();
      raycaster.ray.intersectPlane(groundPlane, clickPosition);
      
      if (clickPosition) {
        handleGroundClick(clickPosition);
      }
    }
  }, [selectedSpell, affectedEntities, handleGroundClick, camera, gl]);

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
      <TargetingVisuals targetingPreview={targetingPreview} />
      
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
      
      {/* Invisible plane for mouse interaction */}
      <mesh
        position={[0, GROUND_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        onPointerMove={handlePointerMove}
        onClick={handleGroundPointerClick}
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
  
  return (
    <div className="absolute top-4 left-4 bg-black/80 p-4 rounded-lg text-white">
      <h3 className="text-lg font-bold mb-2">Spell Selection</h3>
      <div className="space-y-2">
        {availableSpells.map((spell) => (
          <button
            key={spell}
            onClick={() => onSpellChange(spell)}
            className={`block w-full text-left px-3 py-2 rounded transition-colors ${
              selectedSpell === spell
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 hover:bg-gray-600 text-gray-200'
            }`}
          >
            {spell}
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
  
  const handleSpellChange = useCallback((spell: string) => {
    setSelectedSpell(spell);
    // Force scene re-render to clear targeting state
    setSceneKey(prev => prev + 1);
  }, []);
  
  return (
    <div className="w-full h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-black relative">
      <Canvas
        camera={{ position: [8, 8, 8], fov: 75 }}
        shadows
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        <Scene key={sceneKey} selectedSpell={selectedSpell} onSpellCast={setSpellCast} />
      </Canvas>
      
      <SpellControls 
        selectedSpell={selectedSpell}
        onSpellChange={handleSpellChange}
      />
      
      {/* Instructions */}
      <div className="absolute bottom-4 left-4 bg-black/80 p-4 rounded-lg text-white max-w-md">
        <h3 className="text-lg font-bold mb-2">How to Cast Spells</h3>
        <ul className="text-sm space-y-1">
          <li>• <span className="text-green-400">Hover</span> over targets to see if they're in range</li>
          <li>• <span className="text-green-400">Green ring</span> = In range, <span className="text-red-400">Red ring</span> = Out of range</li>
          <li>• <span className="text-yellow-400">Click</span> on targets in range to cast spells</li>
          <li>• Range circles and spell effects show automatically</li>
        </ul>
      </div>
    </div>
  );
}
