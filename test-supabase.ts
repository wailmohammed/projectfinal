// Simple test to check Supabase connection
import { supabase, isSupabaseConfigured } from './services/supabaseClient';

async function testSupabase() {
    console.log('=== SUPABASE CONNECTION TEST ===');
    console.log('Is Configured:', isSupabaseConfigured);

    if (!isSupabaseConfigured) {
        console.error('❌ Supabase not configured! Check your .env file.');
        return;
    }

    try {
        // Test 1: Check connection
        const { data, error } = await supabase.from('portfolios').select('count');

        if (error) {
            console.error('❌ Supabase connection error:', error);
            console.error('Error details:', JSON.stringify(error, null, 2));
        } else {
            console.log('✅ Supabase connected successfully!');
            console.log('Portfolios count:', data);
        }

        // Test 2: Check auth
        const { data: { user } } = await supabase.auth.getUser();
        console.log('Current user:', user ? `✅ ${user.email}` : '❌ Not logged in');

    } catch (err) {
        console.error('❌ Test failed:', err);
    }
}

// Run test
testSupabase();

export { };
