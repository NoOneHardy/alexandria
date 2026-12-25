// Its images and HTML would load from another site if they were rendered.
export const LONG_KETTLE_HAND_OFF_BRIEF = `# Building the kettle

![Sketch of the kettle](https://images.example/kettle.png)

<img src="https://images.example/pixel.png" onerror="document.title = 'Taken over'">

## In short

- **Who:** tea drinkers who hate bitter tea
- **What:** a kettle with four temperatures

## Order of work

${Array.from({length: 60}, (_, index) => `${String(index + 1)}. Boil test number ${String(index + 1)}`).join('\n')}

## What comes last

The pump (\`P-100\`) fits, see the [parts list](https://parts.example/kettle).`
