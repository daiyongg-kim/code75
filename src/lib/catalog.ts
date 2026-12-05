// The LeetCode 75 study plan: problem names, numbers and categories only.
// Statements, examples and tests on this site are written independently.
export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export interface CatalogEntry {
  order: number
  id: number
  slug: string
  title: string
  difficulty: Difficulty
  category: string
}

export const CATALOG: CatalogEntry[] = [
  { order: 1, id: 1768, slug: 'merge-strings-alternately', title: "Merge Strings Alternately", difficulty: 'Easy', category: 'Array / String' },
  { order: 2, id: 1071, slug: 'greatest-common-divisor-of-strings', title: "Greatest Common Divisor of Strings", difficulty: 'Easy', category: 'Array / String' },
  { order: 3, id: 1431, slug: 'kids-with-the-greatest-number-of-candies', title: "Kids With the Greatest Number of Candies", difficulty: 'Easy', category: 'Array / String' },
  { order: 4, id: 605, slug: 'can-place-flowers', title: "Can Place Flowers", difficulty: 'Easy', category: 'Array / String' },
  { order: 5, id: 345, slug: 'reverse-vowels-of-a-string', title: "Reverse Vowels of a String", difficulty: 'Easy', category: 'Array / String' },
  { order: 6, id: 151, slug: 'reverse-words-in-a-string', title: "Reverse Words in a String", difficulty: 'Medium', category: 'Array / String' },
  { order: 7, id: 238, slug: 'product-of-array-except-self', title: "Product of Array Except Self", difficulty: 'Medium', category: 'Array / String' },
  { order: 8, id: 334, slug: 'increasing-triplet-subsequence', title: "Increasing Triplet Subsequence", difficulty: 'Medium', category: 'Array / String' },
  { order: 9, id: 443, slug: 'string-compression', title: "String Compression", difficulty: 'Medium', category: 'Array / String' },
  { order: 10, id: 283, slug: 'move-zeroes', title: "Move Zeroes", difficulty: 'Easy', category: 'Two Pointers' },
  { order: 11, id: 392, slug: 'is-subsequence', title: "Is Subsequence", difficulty: 'Easy', category: 'Two Pointers' },
  { order: 12, id: 11, slug: 'container-with-most-water', title: "Container With Most Water", difficulty: 'Medium', category: 'Two Pointers' },
  { order: 13, id: 1679, slug: 'max-number-of-k-sum-pairs', title: "Max Number of K-Sum Pairs", difficulty: 'Medium', category: 'Two Pointers' },
  { order: 14, id: 643, slug: 'maximum-average-subarray-i', title: "Maximum Average Subarray I", difficulty: 'Easy', category: 'Sliding Window' },
  { order: 15, id: 1456, slug: 'maximum-number-of-vowels-in-a-substring-of-given-length', title: "Maximum Number of Vowels in a Substring of Given Length", difficulty: 'Medium', category: 'Sliding Window' },
  { order: 16, id: 1004, slug: 'max-consecutive-ones-iii', title: "Max Consecutive Ones III", difficulty: 'Medium', category: 'Sliding Window' },
  { order: 17, id: 1493, slug: 'longest-subarray-of-1s-after-deleting-one-element', title: "Longest Subarray of 1's After Deleting One Element", difficulty: 'Medium', category: 'Sliding Window' },
  { order: 18, id: 1732, slug: 'find-the-highest-altitude', title: "Find the Highest Altitude", difficulty: 'Easy', category: 'Prefix Sum' },
  { order: 19, id: 724, slug: 'find-pivot-index', title: "Find Pivot Index", difficulty: 'Easy', category: 'Prefix Sum' },
  { order: 20, id: 2215, slug: 'find-the-difference-of-two-arrays', title: "Find the Difference of Two Arrays", difficulty: 'Easy', category: 'Hash Map / Set' },
  { order: 21, id: 1207, slug: 'unique-number-of-occurrences', title: "Unique Number of Occurrences", difficulty: 'Easy', category: 'Hash Map / Set' },
  { order: 22, id: 1657, slug: 'determine-if-two-strings-are-close', title: "Determine if Two Strings Are Close", difficulty: 'Medium', category: 'Hash Map / Set' },
  { order: 23, id: 2352, slug: 'equal-row-and-column-pairs', title: "Equal Row and Column Pairs", difficulty: 'Medium', category: 'Hash Map / Set' },
  { order: 24, id: 2390, slug: 'removing-stars-from-a-string', title: "Removing Stars From a String", difficulty: 'Medium', category: 'Stack' },
  { order: 25, id: 735, slug: 'asteroid-collision', title: "Asteroid Collision", difficulty: 'Medium', category: 'Stack' },
  { order: 26, id: 394, slug: 'decode-string', title: "Decode String", difficulty: 'Medium', category: 'Stack' },
  { order: 27, id: 933, slug: 'number-of-recent-calls', title: "Number of Recent Calls", difficulty: 'Easy', category: 'Queue' },
  { order: 28, id: 649, slug: 'dota2-senate', title: "Dota2 Senate", difficulty: 'Medium', category: 'Queue' },
  { order: 29, id: 2095, slug: 'delete-the-middle-node-of-a-linked-list', title: "Delete the Middle Node of a Linked List", difficulty: 'Medium', category: 'Linked List' },
  { order: 30, id: 328, slug: 'odd-even-linked-list', title: "Odd Even Linked List", difficulty: 'Medium', category: 'Linked List' },
  { order: 31, id: 206, slug: 'reverse-linked-list', title: "Reverse Linked List", difficulty: 'Easy', category: 'Linked List' },
  { order: 32, id: 2130, slug: 'maximum-twin-sum-of-a-linked-list', title: "Maximum Twin Sum of a Linked List", difficulty: 'Medium', category: 'Linked List' },
  { order: 33, id: 104, slug: 'maximum-depth-of-binary-tree', title: "Maximum Depth of Binary Tree", difficulty: 'Easy', category: 'Binary Tree - DFS' },
  { order: 34, id: 872, slug: 'leaf-similar-trees', title: "Leaf-Similar Trees", difficulty: 'Easy', category: 'Binary Tree - DFS' },
  { order: 35, id: 1448, slug: 'count-good-nodes-in-binary-tree', title: "Count Good Nodes in Binary Tree", difficulty: 'Medium', category: 'Binary Tree - DFS' },
  { order: 36, id: 437, slug: 'path-sum-iii', title: "Path Sum III", difficulty: 'Medium', category: 'Binary Tree - DFS' },
  { order: 37, id: 1372, slug: 'longest-zigzag-path-in-a-binary-tree', title: "Longest ZigZag Path in a Binary Tree", difficulty: 'Medium', category: 'Binary Tree - DFS' },
  { order: 38, id: 236, slug: 'lowest-common-ancestor-of-a-binary-tree', title: "Lowest Common Ancestor of a Binary Tree", difficulty: 'Medium', category: 'Binary Tree - DFS' },
  { order: 39, id: 199, slug: 'binary-tree-right-side-view', title: "Binary Tree Right Side View", difficulty: 'Medium', category: 'Binary Tree - BFS' },
  { order: 40, id: 1161, slug: 'maximum-level-sum-of-a-binary-tree', title: "Maximum Level Sum of a Binary Tree", difficulty: 'Medium', category: 'Binary Tree - BFS' },
  { order: 41, id: 700, slug: 'search-in-a-binary-search-tree', title: "Search in a Binary Search Tree", difficulty: 'Easy', category: 'Binary Search Tree' },
  { order: 42, id: 450, slug: 'delete-node-in-a-bst', title: "Delete Node in a BST", difficulty: 'Medium', category: 'Binary Search Tree' },
  { order: 43, id: 841, slug: 'keys-and-rooms', title: "Keys and Rooms", difficulty: 'Medium', category: 'Graphs - DFS' },
  { order: 44, id: 547, slug: 'number-of-provinces', title: "Number of Provinces", difficulty: 'Medium', category: 'Graphs - DFS' },
  { order: 45, id: 1466, slug: 'reorder-routes-to-make-all-paths-lead-to-the-city-zero', title: "Reorder Routes to Make All Paths Lead to the City Zero", difficulty: 'Medium', category: 'Graphs - DFS' },
  { order: 46, id: 399, slug: 'evaluate-division', title: "Evaluate Division", difficulty: 'Medium', category: 'Graphs - DFS' },
  { order: 47, id: 1926, slug: 'nearest-exit-from-entrance-in-maze', title: "Nearest Exit from Entrance in Maze", difficulty: 'Medium', category: 'Graphs - BFS' },
  { order: 48, id: 994, slug: 'rotting-oranges', title: "Rotting Oranges", difficulty: 'Medium', category: 'Graphs - BFS' },
  { order: 49, id: 215, slug: 'kth-largest-element-in-an-array', title: "Kth Largest Element in an Array", difficulty: 'Medium', category: 'Heap / Priority Queue' },
  { order: 50, id: 2336, slug: 'smallest-number-in-infinite-set', title: "Smallest Number in Infinite Set", difficulty: 'Medium', category: 'Heap / Priority Queue' },
  { order: 51, id: 2542, slug: 'maximum-subsequence-score', title: "Maximum Subsequence Score", difficulty: 'Medium', category: 'Heap / Priority Queue' },
  { order: 52, id: 2462, slug: 'total-cost-to-hire-k-workers', title: "Total Cost to Hire K Workers", difficulty: 'Medium', category: 'Heap / Priority Queue' },
  { order: 53, id: 374, slug: 'guess-number-higher-or-lower', title: "Guess Number Higher or Lower", difficulty: 'Easy', category: 'Binary Search' },
  { order: 54, id: 2300, slug: 'successful-pairs-of-spells-and-potions', title: "Successful Pairs of Spells and Potions", difficulty: 'Medium', category: 'Binary Search' },
  { order: 55, id: 162, slug: 'find-peak-element', title: "Find Peak Element", difficulty: 'Medium', category: 'Binary Search' },
  { order: 56, id: 875, slug: 'koko-eating-bananas', title: "Koko Eating Bananas", difficulty: 'Medium', category: 'Binary Search' },
  { order: 57, id: 17, slug: 'letter-combinations-of-a-phone-number', title: "Letter Combinations of a Phone Number", difficulty: 'Medium', category: 'Backtracking' },
  { order: 58, id: 216, slug: 'combination-sum-iii', title: "Combination Sum III", difficulty: 'Medium', category: 'Backtracking' },
  { order: 59, id: 1137, slug: 'n-th-tribonacci-number', title: "N-th Tribonacci Number", difficulty: 'Easy', category: 'DP - 1D' },
  { order: 60, id: 746, slug: 'min-cost-climbing-stairs', title: "Min Cost Climbing Stairs", difficulty: 'Easy', category: 'DP - 1D' },
  { order: 61, id: 198, slug: 'house-robber', title: "House Robber", difficulty: 'Medium', category: 'DP - 1D' },
  { order: 62, id: 790, slug: 'domino-and-tromino-tiling', title: "Domino and Tromino Tiling", difficulty: 'Medium', category: 'DP - 1D' },
  { order: 63, id: 62, slug: 'unique-paths', title: "Unique Paths", difficulty: 'Medium', category: 'DP - Multidimensional' },
  { order: 64, id: 1143, slug: 'longest-common-subsequence', title: "Longest Common Subsequence", difficulty: 'Medium', category: 'DP - Multidimensional' },
  { order: 65, id: 714, slug: 'best-time-to-buy-and-sell-stock-with-transaction-fee', title: "Best Time to Buy and Sell Stock with Transaction Fee", difficulty: 'Medium', category: 'DP - Multidimensional' },
  { order: 66, id: 72, slug: 'edit-distance', title: "Edit Distance", difficulty: 'Medium', category: 'DP - Multidimensional' },
  { order: 67, id: 338, slug: 'counting-bits', title: "Counting Bits", difficulty: 'Easy', category: 'Bit Manipulation' },
  { order: 68, id: 136, slug: 'single-number', title: "Single Number", difficulty: 'Easy', category: 'Bit Manipulation' },
  { order: 69, id: 1318, slug: 'minimum-flips-to-make-a-or-b-equal-to-c', title: "Minimum Flips to Make a OR b Equal to c", difficulty: 'Medium', category: 'Bit Manipulation' },
  { order: 70, id: 208, slug: 'implement-trie-prefix-tree', title: "Implement Trie (Prefix Tree)", difficulty: 'Medium', category: 'Trie' },
  { order: 71, id: 1268, slug: 'search-suggestions-system', title: "Search Suggestions System", difficulty: 'Medium', category: 'Trie' },
  { order: 72, id: 435, slug: 'non-overlapping-intervals', title: "Non-overlapping Intervals", difficulty: 'Medium', category: 'Intervals' },
  { order: 73, id: 452, slug: 'minimum-number-of-arrows-to-burst-balloons', title: "Minimum Number of Arrows to Burst Balloons", difficulty: 'Medium', category: 'Intervals' },
  { order: 74, id: 739, slug: 'daily-temperatures', title: "Daily Temperatures", difficulty: 'Medium', category: 'Monotonic Stack' },
  { order: 75, id: 901, slug: 'online-stock-span', title: "Online Stock Span", difficulty: 'Medium', category: 'Monotonic Stack' },
]

export const CATEGORIES = [...new Set(CATALOG.map((p) => p.category))]

export const leetcodeUrl = (slug: string) => `https://leetcode.com/problems/${slug}/`
