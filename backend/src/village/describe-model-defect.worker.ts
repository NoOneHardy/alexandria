import {parentPort, workerData} from 'node:worker_threads'
import {z} from 'zod'
import {describeModelDefect} from './describe-model-defect.ts'

const model = z.instanceof(Uint8Array).parse(workerData)

parentPort?.postMessage(await describeModelDefect(Buffer.from(model)))
