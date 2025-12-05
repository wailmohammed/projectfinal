/**
 * Data Migration Utility
 * Migrate data from localStorage to Supabase database
 */

import dbAPI from '../services/dbAPI';

interface MigrationResult {
    success: boolean;
    migrated: number;
    failed: number;
    errors: string[];
}

/**
 * Migrate Goals from localStorage to database
 */
export async function migrateGoals(): Promise<MigrationResult> {
    const result: MigrationResult = {
        success: true,
        migrated: 0,
        failed: 0,
        errors: [],
    };

    try {
        const goalsData = localStorage.getItem('goals');
        if (!goalsData) {
            console.log('No goals data found in localStorage');
            return result;
        }

        const goals = JSON.parse(goalsData);

        for (const goal of goals) {
            try {
                await dbAPI.goals.create({
                    name: goal.name,
                    type: goal.type,
                    target_amount: goal.targetAmount,
                    current_amount: goal.currentAmount || 0,
                    target_date: goal.targetDate,
                    monthly_contribution: goal.monthlyContribution,
                });
                result.migrated++;
            } catch (error) {
                result.failed++;
                result.errors.push(`Failed to migrate goal "${goal.name}": ${error}`);
            }
        }

        // Backup and clear localStorage
        if (result.migrated > 0) {
            localStorage.setItem('goals_backup', goalsData);
            localStorage.removeItem('goals');
            console.log(`✅ Migrated ${result.migrated} goals to database`);
        }

    } catch (error) {
        result.success = false;
        result.errors.push(`Migration failed: ${error}`);
    }

    return result;
}

/**
 * Migrate Achievements from localStorage to database
 */
export async function migrateAchievements(): Promise<MigrationResult> {
    const result: MigrationResult = {
        success: true,
        migrated: 0,
        failed: 0,
        errors: [],
    };

    try {
        const achievementsData = localStorage.getItem('unlockedAchievements');
        if (!achievementsData) {
            console.log('No achievements data found in localStorage');
            return result;
        }

        const achievements = JSON.parse(achievementsData);

        for (const achievementId of achievements) {
            try {
                await dbAPI.achievements.unlock(achievementId, 100);
                result.migrated++;
            } catch (error) {
                result.failed++;
                result.errors.push(`Failed to migrate achievement "${achievementId}": ${error}`);
            }
        }

        // Backup and clear localStorage
        if (result.migrated > 0) {
            localStorage.setItem('achievements_backup', achievementsData);
            localStorage.removeItem('unlockedAchievements');
            console.log(`✅ Migrated ${result.migrated} achievements to database`);
        }

    } catch (error) {
        result.success = false;
        result.errors.push(`Migration failed: ${error}`);
    }

    return result;
}

/**
 * Migrate all data from localStorage to database
 */
export async function migrateAllData(): Promise<{
    goals: MigrationResult;
    achievements: MigrationResult;
    totalMigrated: number;
    totalFailed: number;
}> {
    console.log('🚀 Starting data migration...');

    const goals = await migrateGoals();
    const achievements = await migrateAchievements();

    const totalMigrated = goals.migrated + achievements.migrated;
    const totalFailed = goals.failed + achievements.failed;

    console.log(`
📊 Migration Summary:
  ✅ Goals: ${goals.migrated} migrated, ${goals.failed} failed
  ✅ Achievements: ${achievements.migrated} migrated, ${achievements.failed} failed
  📈 Total: ${totalMigrated} items migrated successfully
  ${totalFailed > 0 ? `⚠️  ${totalFailed} items failed` : ''}
  `);

    // Show migration results to user
    if (totalMigrated > 0) {
        const message = `Successfully migrated ${totalMigrated} items to database!`;
        console.log(`✅ ${message}`);

        // Optional: Show toast notification
        if (typeof window !== 'undefined' && (window as any).showToast) {
            (window as any).showToast(message, 'success');
        }
    }

    return {
        goals,
        achievements,
        totalMigrated,
        totalFailed,
    };
}

/**
 * Check if migration is needed
 */
export function needsMigration(): boolean {
    const hasGoals = localStorage.getItem('goals') !== null;
    const hasAchievements = localStorage.getItem('unlockedAchievements') !== null;

    return hasGoals || hasAchievements;
}

/**
 * Restore from backup (in case migration failed)
 */
export function restoreFromBackup(): void {
    const goalsBackup = localStorage.getItem('goals_backup');
    const achievementsBackup = localStorage.getItem('achievements_backup');

    if (goalsBackup) {
        localStorage.setItem('goals', goalsBackup);
        localStorage.removeItem('goals_backup');
        console.log('✅ Restored goals from backup');
    }

    if (achievementsBackup) {
        localStorage.setItem('unlockedAchievements', achievementsBackup);
        localStorage.removeItem('achievements_backup');
        console.log('✅ Restored achievements from backup');
    }
}

/**
 * Clear all backups
 */
export function clearBackups(): void {
    localStorage.removeItem('goals_backup');
    localStorage.removeItem('achievements_backup');
    console.log('✅ Cleared migration backups');
}

export default {
    migrateGoals,
    migrateAchievements,
    migrateAllData,
    needsMigration,
    restoreFromBackup,
    clearBackups,
};
