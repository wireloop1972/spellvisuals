#!/usr/bin/env python3
"""
Lightning Bolt Targeting Calculator

Calculates precise line-based targeting for Lightning Bolt spells in D&D.
Uses mathematical precision for line-of-sight, entity detection, and path calculation.
"""

import json
import math
from typing import List, Dict, Tuple, Optional

class Vector3:
    def __init__(self, x: float = 0, y: float = 0, z: float = 0):
        self.x = x
        self.y = y
        self.z = z
    
    def distance_to(self, other: 'Vector3') -> float:
        dx = self.x - other.x
        dy = self.y - other.y
        dz = self.z - other.z
        return math.sqrt(dx*dx + dy*dy + dz*dz)
    
    def normalize(self) -> 'Vector3':
        length = math.sqrt(self.x*self.x + self.y*self.y + self.z*self.z)
        if length == 0:
            return Vector3(0, 0, 0)
        return Vector3(self.x/length, self.y/length, self.z/length)
    
    def subtract(self, other: 'Vector3') -> 'Vector3':
        return Vector3(self.x - other.x, self.y - other.y, self.z - other.z)
    
    def add(self, other: 'Vector3') -> 'Vector3':
        return Vector3(self.x + other.x, self.y + other.y, self.z + other.z)
    
    def multiply_scalar(self, scalar: float) -> 'Vector3':
        return Vector3(self.x * scalar, self.y * scalar, self.z * scalar)
    
    def dot(self, other: 'Vector3') -> float:
        return self.x * other.x + self.y * other.y + self.z * other.z
    
    def to_dict(self) -> Dict[str, float]:
        return {"x": self.x, "y": self.y, "z": self.z}

class LightningBoltCalculator:
    def __init__(self, range_feet: float = 100, line_width_feet: float = 5):
        """
        Initialize Lightning Bolt calculator
        
        Args:
            range_feet: Maximum range in feet (default 100 for Lightning Bolt)
            line_width_feet: Width of the lightning line in feet (default 5)
        """
        self.range_feet = range_feet
        self.line_width_feet = line_width_feet
        self.range_units = range_feet / 5  # Convert to game units (5 feet per unit)
        self.line_width_units = line_width_feet / 5
    
    def calculate_line_targeting(self, 
                               caster_pos: Dict[str, float],
                               target_pos: Dict[str, float],
                               entities: List[Dict]) -> Dict:
        """
        Calculate Lightning Bolt line targeting with mathematical precision
        
        Args:
            caster_pos: Caster position {x, y, z}
            target_pos: Target position {x, y, z}
            entities: List of entities with positions
            
        Returns:
            Dictionary with line path, affected entities, and targeting info
        """
        caster = Vector3(caster_pos['x'], caster_pos['y'], caster_pos['z'])
        target = Vector3(target_pos['x'], target_pos['y'], target_pos['z'])
        
        # Calculate line direction and actual end point
        direction = target.subtract(caster).normalize()
        actual_end = caster.add(direction.multiply_scalar(self.range_units))
        
        # Find all entities intersecting with the line
        affected_entities = []
        
        for entity in entities:
            if not entity.get('components', {}).get('transform', {}).get('position'):
                continue
                
            entity_pos_dict = entity['components']['transform']['position']
            entity_pos = Vector3(entity_pos_dict['x'], entity_pos_dict['y'], entity_pos_dict['z'])
            
            # Skip the caster
            if entity.get('id') == 'pc_mage':
                continue
            
            # Calculate distance from entity to line
            distance_to_line = self._point_to_line_distance(entity_pos, caster, actual_end)
            
            # Check if entity is within line width and range
            if distance_to_line <= self.line_width_units / 2:
                # Also check if entity is within the line segment (not beyond endpoints)
                if self._is_point_on_line_segment(entity_pos, caster, actual_end):
                    affected_entities.append({
                        'id': entity['id'],
                        'distance_from_caster': caster.distance_to(entity_pos),
                        'distance_to_line': distance_to_line,
                        'position': entity_pos.to_dict()
                    })
        
        # Sort by distance from caster (lightning hits closest first)
        affected_entities.sort(key=lambda e: e['distance_from_caster'])
        
        # Calculate line segments for visual representation
        line_segments = self._calculate_line_segments(caster, actual_end, affected_entities)
        
        return {
            'line_start': caster.to_dict(),
            'line_end': actual_end.to_dict(),
            'direction': direction.to_dict(),
            'range_units': self.range_units,
            'line_width_units': self.line_width_units,
            'affected_entities': [e['id'] for e in affected_entities],
            'entity_details': affected_entities,
            'line_segments': line_segments,
            'total_affected': len(affected_entities)
        }
    
    def _point_to_line_distance(self, point: Vector3, line_start: Vector3, line_end: Vector3) -> float:
        """Calculate shortest distance from point to line segment"""
        line_vec = line_end.subtract(line_start)
        point_vec = point.subtract(line_start)
        
        line_length_squared = line_vec.dot(line_vec)
        if line_length_squared == 0:
            return point.distance_to(line_start)
        
        # Project point onto line
        t = max(0, min(1, point_vec.dot(line_vec) / line_length_squared))
        projection = line_start.add(line_vec.multiply_scalar(t))
        
        return point.distance_to(projection)
    
    def _is_point_on_line_segment(self, point: Vector3, line_start: Vector3, line_end: Vector3) -> bool:
        """Check if point is within the line segment bounds"""
        line_vec = line_end.subtract(line_start)
        point_vec = point.subtract(line_start)
        
        line_length_squared = line_vec.dot(line_vec)
        if line_length_squared == 0:
            return False
        
        t = point_vec.dot(line_vec) / line_length_squared
        return 0 <= t <= 1
    
    def _calculate_line_segments(self, start: Vector3, end: Vector3, entities: List[Dict]) -> List[Dict]:
        """Calculate line segments for visual effects (main bolt, branches, etc.)"""
        segments = []
        
        # Main lightning bolt
        segments.append({
            'type': 'main_bolt',
            'start': start.to_dict(),
            'end': end.to_dict(),
            'intensity': 1.0
        })
        
        # Add small branches at entity hit points
        for entity in entities:
            entity_pos = Vector3(entity['position']['x'], entity['position']['y'], entity['position']['z'])
            
            # Create small branch effects
            for i in range(2):  # 2 small branches per hit
                branch_offset = Vector3(
                    (hash(entity['id'] + str(i)) % 100 - 50) / 100.0,
                    0,
                    (hash(entity['id'] + str(i + 10)) % 100 - 50) / 100.0
                ).multiply_scalar(0.5)  # Small branches
                
                branch_end = entity_pos.add(branch_offset)
                
                segments.append({
                    'type': 'branch',
                    'start': entity_pos.to_dict(),
                    'end': branch_end.to_dict(),
                    'intensity': 0.6
                })
        
        return segments

def calculate_lightning_targeting(caster_pos: Dict[str, float], 
                                target_pos: Dict[str, float], 
                                entities: List[Dict],
                                range_feet: float = 100) -> str:
    """
    Main function to calculate Lightning Bolt targeting
    
    Returns JSON string with targeting results
    """
    calculator = LightningBoltCalculator(range_feet)
    result = calculator.calculate_line_targeting(caster_pos, target_pos, entities)
    return json.dumps(result, indent=2)

if __name__ == "__main__":
    # Test with sample data
    test_caster = {"x": 0, "y": 0, "z": 0}
    test_target = {"x": 10, "y": 0, "z": 0}
    test_entities = [
        {
            "id": "pc_mage",
            "components": {
                "transform": {
                    "position": {"x": 0, "y": 0, "z": 0}
                }
            }
        },
        {
            "id": "goblin_1",
            "components": {
                "transform": {
                    "position": {"x": 5, "y": 0, "z": 0.5}
                }
            }
        },
        {
            "id": "goblin_2",
            "components": {
                "transform": {
                    "position": {"x": 8, "y": 0, "z": -0.3}
                }
            }
        }
    ]
    
    result = calculate_lightning_targeting(test_caster, test_target, test_entities)
    print("Lightning Bolt Targeting Result:")
    print(result)
