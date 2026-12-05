from typing import List

class Solution:
    def moveZeroes(self, nums: List[int]) -> None:
        write = 0
        for i, x in enumerate(nums):
            if x != 0:
                nums[write], nums[i] = nums[i], nums[write]
                write += 1
