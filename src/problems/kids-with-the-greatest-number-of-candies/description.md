`candies[i]` is how many candies kid `i` has, and you also hold `extraCandies` spare
candies.

For each kid, imagine giving them **all** of the spare candies. Would they then have at
least as many candies as every other kid (ties count)? Return a list of booleans with the
answer for each kid, in order.

**Constraints**
- `2 <= len(candies) <= 100`
- `1 <= candies[i] <= 100`
- `1 <= extraCandies <= 50`
