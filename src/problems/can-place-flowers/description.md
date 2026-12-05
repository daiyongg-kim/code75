A row of plots is described by `flowerbed`, where `1` means the plot already has a flower
and `0` means it is empty. Flowers can't grow in two **neighbouring** plots.

Can you plant `n` more flowers without breaking that rule? Return `True` or `False`.
The input never already breaks the rule.

**Constraints**
- `1 <= len(flowerbed) <= 20000`
- `flowerbed[i]` is `0` or `1`, and no two `1`s are next to each other
- `0 <= n <= len(flowerbed)`
