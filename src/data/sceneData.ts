import { Entity } from '@/types/ecs';
import { GROUND_Y } from '@/utils/spellUtils';

// Dummy scene data from the guide
export const entities: Entity[] = [
  {
    id: 'pc_mage',
    components: {
      transform: { 
        type: 'transform',
        position: { x: 0, y: GROUND_Y + 0.5, z: 0 }, // Raised for model center
        rotation: { x: 0, y: Math.PI / 4, z: 0 }, // Face towards goblin (45 degrees)
        scale: { x: 1, y: 1, z: 1 } 
      },
      render: { 
        type: 'render',
        modelId: 'humanbard1', // Using the bard model from public/models/
        visible: true, 
        opacity: 1, 
        scale: 1, 
        color: '#ffffff' 
      },
      character: {
        type: 'character',
        name: 'Aeren',
        class: 'Wizard',
        subclass: null,
        level: 3,
        race: 'High Elf',
        background: 'Sage',
        alignment: 'NG',
        experience_points: 900,
        inspiration: false,
        proficiency_bonus: 2,
        ability_scores: { 
          strength: 8, 
          dexterity: 14, 
          constitution: 12, 
          intelligence: 16, 
          wisdom: 12, 
          charisma: 10 
        },
        saving_throws: { 
          strength: false, 
          dexterity: false, 
          constitution: false, 
          intelligence: true, 
          wisdom: true, 
          charisma: false 
        },
        skills: { 
          arcana: { proficient: true, expertise: false }, 
          perception: { proficient: false, expertise: false } 
        } as any,
        armor_class: 13,
        initiative: 2,
        speed: 6,
        hit_point_maximum: 18,
        current_hit_points: 18,
        temporary_hit_points: 0,
        hit_dice: '3d6',
        death_saves: { successes: 0, failures: 0 },
        attacks: [],
        actions: [],
        proficiencies: {} as any,
        features_traits: [],
        spellcasting: {
          spell_ability: 'intelligence',
          spell_save_dc: 13,
          spell_attack_bonus: 5,
          cantrips_known: ['Fire Bolt'],
          prepared_spells: ['Burning Hands'],
          slots_total: { 1: 4, 2: 0, 3: 0 },
          slots_expended: { 1: 0, 2: 0, 3: 0 },
        },
        personality_traits: '',
        ideals: '',
        bonds: '',
        flaws: '',
        notes: '',
        equipment: ['quarterstaff'],
      },
      health: { 
        type: 'health',
        maxHp: 18, 
        currentHp: 18, 
        temporaryHp: 0 
      },
      selection: { 
        type: 'selection',
        selected: true, 
        highlightColor: '#4ade80', 
        ringRadius: 0.5, 
        ringThickness: 0.02 
      },
    },
  },
  {
    id: 'mob_goblin_1',
    components: {
      transform: { 
        type: 'transform',
        position: { x: 2, y: GROUND_Y + 0.5, z: -1 }, // Moved closer for Burning Hands range, raised for model center
        rotation: { x: 0, y: -Math.PI * 3/4, z: 0 }, // Face towards mage (-135 degrees)
        scale: { x: 1, y: 1, z: 1 } 
      },
      render: { 
        type: 'render',
        modelId: 'goblin_spear1', // Using the goblin model from public/models/
        visible: true, 
        opacity: 1, 
        scale: 1, 
        color: '#9acd32' 
      },
      character: {
        type: 'character',
        name: 'Goblin',
        type: 'monster',
        level: 1,
        armorClass: 15,
        speed: 6,
        abilities: { 
          strength: 8, 
          dexterity: 14, 
          constitution: 10, 
          intelligence: 10, 
          wisdom: 8, 
          charisma: 8 
        },
        savingThrows: { dexterity: 2 },
        skills: { stealth: 6 },
        proficiencyBonus: 2,
      },
      health: { 
        type: 'health',
        maxHp: 7, 
        currentHp: 7, 
        temporaryHp: 0 
      },
      selection: { 
        type: 'selection',
        selected: false, 
        highlightColor: '#ef4444', 
        ringRadius: 0.45, 
        ringThickness: 0.02 
      },
    },
  },
  {
    id: 'mob_goblin_2',
    components: {
      transform: { 
        type: 'transform',
        position: { x: 1.5, y: GROUND_Y + 0.5, z: -2 }, // Position for AoE testing
        rotation: { x: 0, y: -Math.PI / 2, z: 0 }, // Face towards mage
        scale: { x: 1, y: 1, z: 1 } 
      },
      render: { 
        type: 'render',
        modelId: 'goblin_spear1', // Using the goblin model from public/models/
        visible: true, 
        opacity: 1, 
        scale: 1, 
        color: '#8fbc8f' // Different green shade
      },
      character: {
        type: 'character',
        name: 'Goblin 2',
        type: 'monster',
        level: 1,
        armorClass: 15,
        speed: 6,
        abilities: { 
          strength: 8, 
          dexterity: 14, 
          constitution: 10, 
          intelligence: 10, 
          wisdom: 8, 
          charisma: 8 
        },
        savingThrows: { dexterity: 2 },
        skills: { stealth: 6 },
        proficiencyBonus: 2,
      },
      health: { 
        type: 'health',
        maxHp: 7, 
        currentHp: 7, 
        temporaryHp: 0 
      },
      selection: { 
        type: 'selection',
        selected: false, 
        highlightColor: '#ef4444', 
        ringRadius: 0.45, 
        ringThickness: 0.02 
      },
    },
  },
] as const;

export const initiativeOrder = ['pc_mage', 'mob_goblin_1', 'mob_goblin_2'];
export const currentTurnIndex = 0;
export const round = 1;
