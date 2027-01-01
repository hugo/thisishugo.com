import {Logger} from 'effect'

export const Logging = Logger.layer([Logger.consoleJson])
