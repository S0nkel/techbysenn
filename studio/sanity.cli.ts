import {defineCliConfig} from 'sanity/cli'
import {dataset, projectId} from './src/env'

export default defineCliConfig({
  api: {projectId, dataset},
  studioHost: 'techbysenn',
  deployment: {appId: 'ljehxvvmhd091w7vrrr1dsk9', autoUpdates: false},
})
