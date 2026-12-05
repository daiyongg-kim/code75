from typing import List

class Solution:
    def compress(self, chars: List[str]) -> int:
        write = read = 0
        while read < len(chars):
            ch, start = chars[read], read
            while read < len(chars) and chars[read] == ch:
                read += 1
            chars[write] = ch
            write += 1
            if read - start > 1:
                for digit in str(read - start):
                    chars[write] = digit
                    write += 1
        return write
