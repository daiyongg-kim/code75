from typing import List

class Solution:
    def canPlaceFlowers(self, flowerbed: List[int], n: int) -> bool:
        bed = flowerbed[:]
        for i in range(len(bed)):
            if bed[i] == 0 and (i == 0 or bed[i - 1] == 0) and (i == len(bed) - 1 or bed[i + 1] == 0):
                bed[i] = 1
                n -= 1
        return n <= 0
