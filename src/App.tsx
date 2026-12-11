1s
1s
4s
0s
13s
Run npm install

added 132 packages, and audited 133 packages in 7s

25 packages are looking for funding
  run `npm fund` for details

2 vulnerabilities (1 moderate, 1 high)

To address all issues (including breaking changes), run:
  npm audit fix --force

Run `npm audit` for details.

added 91 packages, and audited 224 packages in 3s

36 packages are looking for funding
  run `npm fund` for details

3 vulnerabilities (1 moderate, 2 high)

To address issues that do not require attention, run:
  npm audit fix

To address all issues (including breaking changes), run:
  npm audit fix --force

Run `npm audit` for details.

added 58 packages, and audited 282 packages in 3s

48 packages are looking for funding
  run `npm fund` for details

7 vulnerabilities (5 moderate, 2 high)

To address issues that do not require attention, run:
  npm audit fix

To address all issues possible (including breaking changes), run:
  npm audit fix --force

Some issues need review, and may require choosing
a different dependency.

Run `npm audit` for details.

> aqaraty@1.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 3 modules transformed.
x Build failed in 166ms
error during build:
[vite:esbuild] Transform failed with 1 error:
/home/runner/work/aqaraty/aqaraty/src/App.tsx:116:0: ERROR: Unexpected end of file
file: /home/runner/work/aqaraty/aqaraty/src/App.tsx:116:0

Unexpected end of file
114|                    </div>
115|                  );
116|  
   |  ^

    at failureErrorWithLog (/home/runner/work/aqaraty/aqaraty/node_modules/esbuild/lib/main.js:1472:15)
    at /home/runner/work/aqaraty/aqaraty/node_modules/esbuild/lib/main.js:755:50
    at responseCallbacks.<computed> (/home/runner/work/aqaraty/aqaraty/node_modules/esbuild/lib/main.js:622:9)
    at handleIncomingPacket (/home/runner/work/aqaraty/aqaraty/node_modules/esbuild/lib/main.js:677:12)
    at Socket.readFromStdout (/home/runner/work/aqaraty/aqaraty/node_modules/esbuild/lib/main.js:600:7)
    at Socket.emit (node:events:524:28)
    at addChunk (node:internal/streams/readable:561:12)
    at readableAddChunkPushByteMode (node:internal/streams/readable:512:3)
    at Readable.push (node:internal/streams/readable:392:5)
    at Pipe.onStreamRead (node:internal/stream_base_commons:191:23)
Error: Process completed with exit code
