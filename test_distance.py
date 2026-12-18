"""Run with python test_distance.py. The live feed worker stays off."""
import unittest
from unittest.mock import patch

# The archived monitor schedules network refreshes on import.
with patch("threading.Thread.start"):
    from app import haversine


class DistanceTests(unittest.TestCase):
    def test_same_point(self):
        point = {"lat": 47.5, "lon": 7.6}
        self.assertEqual(haversine(point, point), 0)

    def test_crossing_the_date_line(self):
        west = {"lat": 0, "lon": 179.5}
        east = {"lat": 0, "lon": -179.5}
        self.assertAlmostEqual(haversine(west, east), 111.195, places=2)
        self.assertAlmostEqual(haversine(west, east), haversine(east, west))

    def test_polar_convergence(self):
        a = {"lat": 89, "lon": 0}
        b = {"lat": 89, "lon": 180}
        self.assertAlmostEqual(haversine(a, b), 222.39, places=2)


if __name__ == "__main__":
    unittest.main()
