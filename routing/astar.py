import heapq

def get_risk(conf):
    if conf >= 0.85:   return "HIGH"
    elif conf >= 0.60: return "MEDIUM"
    else:              return "LOW"

def build_grid(width=640, height=640, detections=[], cell_size=10):
    """
    Convert mine detections into a blocked grid.
    Each mine blocks its cell + 1 cell buffer around it.
    """
    cols  = width  // cell_size
    rows  = height // cell_size
    grid  = [[0] * cols for _ in range(rows)]

    for d in detections:
        cx = d.get("cx", 0)
        cy = d.get("cy", 0)
        r  = int(d.get("confidence", 0.5) * 3) + 2  # higher conf = bigger block
        gc = cx // cell_size
        gr = cy // cell_size

        # Block mine cell + buffer
        for dr in range(-r, r+1):
            for dc in range(-r, r+1):
                nr, nc = gr+dr, gc+dc
                if 0 <= nr < rows and 0 <= nc < cols:
                    grid[nr][nc] = 1

    return grid, rows, cols


def astar(grid, start, end):
    """
    A* pathfinding algorithm.
    Finds safest path from start to end avoiding blocked cells.

    Args:
        grid:  2D list (0=safe, 1=blocked)
        start: (row, col) tuple
        end:   (row, col) tuple

    Returns:
        List of (row, col) tuples representing the path
    """
    rows = len(grid)
    cols = len(grid[0])

    def heuristic(a, b):
        # Manhattan distance
        return abs(a[0]-b[0]) + abs(a[1]-b[1])

    # (f_score, g_score, position, path)
    open_set = [(0 + heuristic(start, end), 0, start, [start])]
    visited  = set()

    while open_set:
        f, g, current, path = heapq.heappop(open_set)

        if current in visited:
            continue
        visited.add(current)

        # Reached destination
        if current == end:
            return path

        # Check all 4 neighbors
        for dr, dc in [(-1,0),(1,0),(0,-1),(0,1)]:
            nr, nc = current[0]+dr, current[1]+dc
            neighbor = (nr, nc)

            if (0 <= nr < rows and
                0 <= nc < cols and
                grid[nr][nc] == 0 and
                neighbor not in visited):

                new_g = g + 1
                new_f = new_g + heuristic(neighbor, end)
                heapq.heappush(open_set, (new_f, new_g, neighbor, path + [neighbor]))

    return []  # No path found


def path_to_pixels(path, cell_size=10):
    """Convert grid path back to pixel coordinates."""
    return [{"x": c*cell_size, "y": r*cell_size} for r,c in path]


if __name__ == "__main__":
    # Test with sample detections
    detections = [
        {"cx": 200, "cy": 200, "confidence": 0.90},
        {"cx": 300, "cy": 300, "confidence": 0.75},
        {"cx": 400, "cy": 250, "confidence": 0.65},
    ]

    grid, rows, cols = build_grid(640, 640, detections)
    start = (0, 0)
    end   = (rows-1, cols-1)
    path  = astar(grid, start, end)

    if path:
        pixels = path_to_pixels(path)
        print(f"Path found! Steps: {len(path)}")
        print(f"Start: {pixels[0]}")
        print(f"End:   {pixels[-1]}")
        print(f"Sample waypoints: {pixels[::10][:5]}")
    else:
        print("No path found!")