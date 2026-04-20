const PackageJsonParser = require('./PackageJsonParser');
const PackageLockJsonParser = require('./PackageLockJsonParser');
const YarnLockParser = require('./YarnLockParser');
const PnpmLockParser = require('./PnpmLockParser');

/**
 * Registry for dependency file parsers
 */
class ParserRegistry {
  constructor() {
    this.parsers = [
      new PackageJsonParser(),
      new PackageLockJsonParser(),
      new YarnLockParser(),
      new PnpmLockParser()
    ];
  }

  /**
   * Get the appropriate parser for a file
   * @param {string} filePath - Path to the dependency file
   * @returns {BaseDependencyParser|null} The parser that can handle the file, or null if none found
   */
  getParser(filePath) {
    // console.log(`[ParserRegistry] getParser for ${filePath}. Parsers: ${this.parsers.length}`);
    const fileName = require('path').basename(filePath);
    for (const parser of this.parsers) {
      try {
        if (parser.canParse(filePath)) {
          return parser;
        }
      } catch (err) {
        console.error(`Error in parser ${parser.getFileType()}:`, err.message);
      }
    }
    return null;
  }

  /**
   * Get all supported file types
   * @returns {string[]} Array of supported file types
   */
  getSupportedFileTypes() {
    return this.parsers.map(parser => parser.getFileType());
  }

  /**
   * Register a new parser
   * @param {BaseDependencyParser} parser - The parser to register
   */
  registerParser(parser) {
    this.parsers.push(parser);
  }
}

module.exports = ParserRegistry;