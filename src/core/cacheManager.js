import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CACHE_DIR = path.join(__dirname, '../../.cache/resources');

/**
 * Ensure cache directory exists
 */
function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

/**
 * Get cache file path for a specific resource
 */
function getCachePath(org, repo, ref, bookCode) {
  return path.join(CACHE_DIR, `${org}_${repo}_${ref}_${bookCode}.json`);
}

/**
 * Get the latest commit SHA for a specific file in a repo
 */
async function getLatestCommitSha(dcsUrl, org, repo, ref, filePath, quiet = true) {
  try {
    const commitsUrl = `${dcsUrl}/api/v1/repos/${org}/${repo}/commits?path=${filePath}&sha=${ref}&limit=1`;
    if (!quiet) console.log(`  Checking for updates: ${commitsUrl}`);

    const response = await axios.get(commitsUrl);

    if (response.data && response.data.length > 0) {
      const latestCommit = response.data[0];
      return {
        sha: latestCommit.sha,
        date: latestCommit.commit.committer.date,
        message: latestCommit.commit.message
      };
    }
    return null;
  } catch (error) {
    if (!quiet) console.error(`  Warning: Could not fetch commit info: ${error.message}`);
    return null;
  }
}

/**
 * Load cached resource if it exists and is up-to-date
 */
export async function loadCachedResource(dcsUrl, org, repo, ref, bookCode, usfmFileName, quiet = true) {
  ensureCacheDir();

  const cachePath = getCachePath(org, repo, ref, bookCode);

  // Check if cache file exists
  if (!fs.existsSync(cachePath)) {
    if (!quiet) console.log(`  No cache found for ${org}/${repo}/${bookCode}`);
    return null;
  }

  // Load cache metadata
  let cacheData;
  try {
    const cacheContent = fs.readFileSync(cachePath, 'utf-8');
    cacheData = JSON.parse(cacheContent);
  } catch (error) {
    if (!quiet) console.error(`  Error reading cache: ${error.message}`);
    return null;
  }

  // Get latest commit info from server
  const latestCommit = await getLatestCommitSha(dcsUrl, org, repo, ref, usfmFileName, quiet);

  if (!latestCommit) {
    // Could not fetch commit info, use cache if it exists
    if (!quiet) console.log(`  Using cached version (could not verify updates)`);
    return cacheData.content;
  }

  // Compare commit SHAs
  if (cacheData.commitSha === latestCommit.sha) {
    if (!quiet) console.log(`  Cache is up-to-date (${latestCommit.sha.substring(0, 8)})`);
    return cacheData.content;
  }

  // Cache is stale
  if (!quiet) {
    console.log(`  Cache is outdated:`);
    console.log(`    Cached: ${cacheData.commitSha?.substring(0, 8)} from ${cacheData.commitDate}`);
    console.log(`    Latest: ${latestCommit.sha.substring(0, 8)} from ${latestCommit.date}`);
    console.log(`    Update: ${latestCommit.message?.substring(0, 60)}...`);
  }

  return null;
}

/**
 * Save resource to cache with metadata
 */
export async function saveCachedResource(dcsUrl, org, repo, ref, bookCode, usfmFileName, content, quiet = true) {
  ensureCacheDir();

  // Get latest commit info
  const latestCommit = await getLatestCommitSha(dcsUrl, org, repo, ref, usfmFileName, quiet);

  const cacheData = {
    org,
    repo,
    ref,
    bookCode,
    usfmFileName,
    content,
    commitSha: latestCommit?.sha || 'unknown',
    commitDate: latestCommit?.date || new Date().toISOString(),
    commitMessage: latestCommit?.message || '',
    cachedAt: new Date().toISOString()
  };

  const cachePath = getCachePath(org, repo, ref, bookCode);

  try {
    fs.writeFileSync(cachePath, JSON.stringify(cacheData, null, 2), 'utf-8');
    if (!quiet) console.log(`  Cached resource at ${cachePath}`);
  } catch (error) {
    if (!quiet) console.error(`  Error saving cache: ${error.message}`);
  }
}

/**
 * Clear all cached resources
 */
export function clearCache() {
  if (fs.existsSync(CACHE_DIR)) {
    const files = fs.readdirSync(CACHE_DIR);
    for (const file of files) {
      fs.unlinkSync(path.join(CACHE_DIR, file));
    }
    console.log(`Cleared ${files.length} cached resources`);
  }
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  ensureCacheDir();

  const files = fs.readdirSync(CACHE_DIR);
  const stats = {
    totalFiles: files.length,
    totalSize: 0,
    resources: []
  };

  for (const file of files) {
    const filePath = path.join(CACHE_DIR, file);
    const fileStats = fs.statSync(filePath);
    stats.totalSize += fileStats.size;

    try {
      const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      stats.resources.push({
        file,
        org: content.org,
        repo: content.repo,
        bookCode: content.bookCode,
        commitSha: content.commitSha?.substring(0, 8),
        commitDate: content.commitDate,
        cachedAt: content.cachedAt,
        size: fileStats.size
      });
    } catch (error) {
      // Skip invalid cache files
    }
  }

  return stats;
}
