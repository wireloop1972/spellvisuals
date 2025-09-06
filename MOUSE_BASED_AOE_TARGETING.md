# Mouse-Based AoE Targeting System

## 🎯 Issues Fixed

Based on your feedback about the AoE targeting system, I've completely redesigned how AoE spells work:

### ❌ **Previous Issues:**
1. **Required entity hover** - Had to hover over entities to see yellow rings
2. **No spell effects** - Ground clicks weren't triggering spell casting
3. **Inconsistent behavior** - AoE spells behaved like single-target spells

### ✅ **New Implementation:**

## 🖱️ **Mouse-Position Based AoE Targeting**

### **How It Works Now:**

#### **🔥 For AoE Spells (Burning Hands):**
1. **Select "Burning Hands"**
2. **Move mouse anywhere on the ground** → Yellow rings automatically appear on entities within the cone
3. **No need to hover over entities** → The cone follows your mouse cursor
4. **Click anywhere on the ground** → All yellow-ringed entities take damage with full spell effects

#### **🎯 For Single Target Spells (Fire Bolt):**
1. **Select "Fire Bolt"**
2. **Hover over specific entity** → Green/red ring for range indication
3. **Click directly on entity** → Only that entity takes damage

## 🔧 **Technical Implementation**

### **Mouse-Position AoE Detection**
```typescript
// Calculate affected entities based on mouse position (for AoE spells)
const getAffectedEntitiesFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
  if (!selectedSpell || !spellMeta[selectedSpell]) return [];
  
  const spell = spellMeta[selectedSpell];
  const plan = planFromMeta(spell, selectedSpell);
  
  // For AoE spells, check which entities are in the area
  if (plan.targeting === 'cone') {
    return getEntitiesInConeFromMousePos(mousePos);
  }
  
  return [];
}, [selectedSpell]);

// Check which entities are within a cone AoE based on mouse position
const getEntitiesInConeFromMousePos = useCallback((mousePos: THREE.Vector3): string[] => {
  const caster = entities.find(e => e.id === 'pc_mage');
  if (!caster?.components.transform) return [];
  
  const casterPos = new THREE.Vector3().copy(caster.components.transform.position);
  const direction = new THREE.Vector3().subVectors(mousePos, casterPos).normalize();
  
  const affectedEntities: string[] = [];
  const coneRange = 3.0; // 15 feet / 5
  const coneAngle = Math.PI / 3; // 60 degrees
  
  // Check all entities (except caster) to see if they're in the cone
  entities.forEach(entity => {
    if (entity.id === 'pc_mage' || !entity.components.transform) return;
    
    const entityPos = new THREE.Vector3().copy(entity.components.transform.position);
    const toEntity = new THREE.Vector3().subVectors(entityPos, casterPos);
    const distance = toEntity.length();
    
    // Check if entity is within cone range and angle
    if (distance <= coneRange) {
      const angle = toEntity.normalize().angleTo(direction);
      if (angle <= coneAngle / 2) {
        affectedEntities.push(entity.id);
      }
    }
  });
  
  return affectedEntities;
}, []);
```

### **Real-Time Mouse Tracking**
```typescript
// Handle mouse movement for targeting
const handlePointerMove = useCallback((event: any) => {
  // ... raycast to ground plane ...
  
  if (intersection) {
    setMousePosition(intersection);
    
    // For AoE spells, calculate affected entities based on mouse position
    if (selectedSpell && spellMeta[selectedSpell]) {
      const spell = spellMeta[selectedSpell];
      const plan = planFromMeta(spell, selectedSpell);
      
      // Update affected entities for AoE spells
      if (plan.targeting === 'cone') {
        const affected = getAffectedEntitiesFromMousePos(intersection);
        setAffectedEntities(affected); // This triggers yellow rings!
      } else {
        setAffectedEntities([]);
      }
    }
    
    // Update targeting preview (cone visualization)
    // ...
  }
}, [camera, gl, selectedSpell, selectedTarget, getAffectedEntitiesFromMousePos]);
```

### **Ground Click Casting**
```typescript
// Handle ground plane clicks
const handleGroundPointerClick = useCallback((event: any) => {
  if (!selectedSpell || !spellMeta[selectedSpell]) return;
  
  const spell = spellMeta[selectedSpell];
  const plan = planFromMeta(spell, selectedSpell);
  
  // Only handle AoE spells when there are affected entities
  if (plan.targeting === 'cone' && affectedEntities.length > 0) {
    event.stopPropagation();
    
    // Get click position and cast spell
    const raycaster = new THREE.Raycaster();
    // ... raycast logic ...
    
    if (clickPosition) {
      handleGroundClick(clickPosition); // Triggers full spell effects!
    }
  }
}, [selectedSpell, affectedEntities, handleGroundClick, camera, gl]);
```

## 🎮 **User Experience**

### **Visual Feedback System:**

#### **🔥 Burning Hands (AoE):**
- **Move mouse** → Cone visualization follows cursor
- **Entities in cone** → Get yellow pulsing rings automatically
- **Click anywhere** → All yellow entities take damage
- **Spell effects** → Fire particles, damage numbers, saving throws

#### **🎯 Fire Bolt (Single Target):**
- **Hover entity** → Green (in range) or red (out of range) ring
- **Click entity** → Single target damage and effects

### **No More Entity Hovering Required!**

The key improvement is that **AoE spells now work purely based on mouse position on the ground**, not entity interaction:

✅ **Mouse-driven targeting** - Move mouse to aim the cone
✅ **Automatic entity detection** - Yellow rings appear without hovering
✅ **Ground-click casting** - Click anywhere when targets are available
✅ **Full spell effects** - Particles, damage, saving throws for all affected
✅ **Intuitive UX** - Matches tactical RPG expectations

## 🚀 **Result**

### **Before:**
- Had to hover over entities to see AoE effects
- Ground clicks didn't work
- Confusing targeting system

### **After:**
- **Just move your mouse** → See exactly what the AoE will hit
- **Click anywhere** → Cast the spell affecting all yellow targets
- **Clear visual feedback** → Cone follows mouse, yellow rings show targets
- **Professional behavior** → Works like modern tactical RPGs

## 🎯 **Demo Flow:**

1. **Select "Burning Hands"**
2. **Move mouse around the battlefield** → Watch the cone visualization and yellow rings update in real-time
3. **Position to hit both goblins** → Both get yellow rings
4. **Click anywhere on the ground** → 🔥 Both goblins take damage with full effects!

**Perfect tactical spell casting! The system now behaves exactly as expected for AoE spells.** 🔥⚡👥
