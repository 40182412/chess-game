# Knightfall Chess

Play chess against the computer or a friend on the same device. The game runs offline in a browser with no installation, build step or account required.

## Run on Windows

1. On the repository page, click **Code → Download ZIP**.
2. Right-click the downloaded ZIP and choose **Extract All**.
3. Open the extracted folder and double-click **index.html**. Choose Edge or Chrome if prompted.

Keep **index.html**, **style.css** and **script.js** together. Opening the HTML file on GitHub shows the source code. Opening the extracted copy in a browser starts the game.

## Play

You start as White against the computer on Medium. Click the pawn on e2, then click e4 to make your first move. You can also drag pieces. Dots show legal moves and rings show captures.

- **New game** lets you choose Easy, Medium or Hard, play as Black, or choose a friend on this device.
- **Hint** highlights a suggested move. **Undo** takes back your move and the computer's reply. In two-player mode it takes back one move.
- **Flip** rotates the board. **Sound** toggles the move sounds.
- With a square focused, use the arrow keys to move, Enter or Space to select, and Escape to clear the selection.

The game supports castling, en passant and promotion. It automatically ends a game at threefold repetition or the 50-move threshold. Reloading the page resets the game.

## Explore the code

Open the extracted folder in VS Code.

| File | What to look for |
| --- | --- |
| index.html | Game layout, controls and settings |
| style.css | Board colours, highlights and responsive layout |
| script.js | Chess rules, computer opponent, artwork and interaction |

In script.js, start with select() for a square click, moves() for legal moves, play() for updating a position and render() for drawing the board.
