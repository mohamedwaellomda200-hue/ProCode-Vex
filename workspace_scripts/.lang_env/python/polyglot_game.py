# Polyglot Game Runtime Helper for Python
import math, random, time

class Vec2:
    def __init__(self, x=0.0, y=0.0):
        self.x = x
        self.y = y
    def distance_to(self, other):
        return math.hypot(self.x - other.x, self.y - other.y)

class GridCanvas:
    def __init__(self, width=20, height=12, fill='.'):
        self.width = width
        self.height = height
        self.cells = [[fill for _ in range(width)] for _ in range(height)]
    def plot(self, x, y, ch='@'):
        if 0 <= x < self.width and 0 <= y < self.height:
            self.cells[y][x] = ch
    def render(self):
        return "\n".join("".join(row) for row in self.cells)
