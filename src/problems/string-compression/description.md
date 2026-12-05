Compress the list of characters `chars` **in place** and return the new length.

Each run of the same character becomes that character, followed by the run length if
the run is longer than 1. For example `["x","x","x","y"]` becomes `["x","3","y"]`. A
length of 10 or more is written as separate digit characters (`12` becomes `"1","2"`).

Write the result into the start of `chars` and return its length `k`. Only `chars[:k]`
is checked. Aim for O(1) extra space.

**Constraints**
- `1 <= len(chars) <= 2000`
- `chars[i]` is a letter, digit or symbol.
